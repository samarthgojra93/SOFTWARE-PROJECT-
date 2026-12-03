'use strict';

const express = require('express');
const Food = require('../models/Food');
const Mapping = require('../models/Mapping');
const MealChart = require('../models/MealChart');
const { requireAuth } = require('../middleware/auth');
const { parseBody, z } = require('../utils/validate');
const { badRequest, notFound } = require('../utils/errors');
const { NUTRIENT_KEYS } = require('../utils/constants');

const router = express.Router();

const foodNutrientsSchema = z.object(
  Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, z.number().min(0).max(100000).optional()]))
);

const customFoodSchema = z.object({
  name: z.string().min(1).max(120),
  aliases: z.array(z.string().max(60)).max(20).default([]),
  category: z.enum(['grains', 'pulses', 'vegetables', 'non_veg', 'dairy', 'fruits', 'snacks', 'sweets', 'beverages', 'nuts_seeds', 'condiments', 'other']).default('other'),
  servingLabel: z.string().max(80).default('1 serving'),
  nutrients: foodNutrientsSchema,
});

router.get('/search', requireAuth, async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const limit = Math.min(50, Number(req.query.limit) || 20);
    if (!q) return res.json({ foods: [] });

    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const foods = await Food.find({
      $or: [{ name: regex }, { aliases: regex }],
    })
      .limit(limit)
      .lean();

    return res.json({ foods });
  } catch (err) {
    return next(err);
  }
});

router.get('/unmapped', requireAuth, async (req, res, next) => {
  try {
    const charts = await MealChart.find({ userId: req.userId }).lean();
    const items = [];
    for (const chart of charts) {
      for (const u of chart.unmappedItems || []) items.push({ ...u, chartId: chart._id, chartName: chart.name });
    }
    return res.json({ items });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const food = await Food.findOne({ _id: req.params.id, $or: [{ userId: null }, { userId: req.userId }] }).lean();
    if (!food) return next(notFound('Food not found'));
    return res.json({ food });
  } catch (err) {
    return next(err);
  }
});

router.post('/', requireAuth, parseBody(customFoodSchema), async (req, res, next) => {
  try {
    const food = await Food.create({ ...req.body, isCustom: true, userId: req.userId });
    return res.status(201).json({ food });
  } catch (err) {
    return next(err);
  }
});

/**
 * Resolve an unmapped raw item to a food (existing or custom).
 * Remembers the mapping for future charts.
 */
router.post('/map', requireAuth, parseBody(z.object({
  rawText: z.string().min(1).max(120),
  foodId: z.string().optional(),
  customFood: customFoodSchema.optional(),
  chartId: z.string().optional(),
  day: z.string().optional(),
  meal: z.string().optional(),
  index: z.number().optional(),
})), async (req, res, next) => {
  try {
    let foodId = req.body.foodId;
    if (!foodId && req.body.customFood) {
      const food = await Food.create({ ...req.body.customFood, isCustom: true, userId: req.userId });
      foodId = String(food._id);
    }
    if (!foodId) return next(badRequest('Provide foodId or customFood'));

    const food = await Food.findOne({ _id: foodId, $or: [{ userId: null }, { userId: req.userId }] }).lean();
    if (!food) return next(notFound('Food not found'));

    await Mapping.findOneAndUpdate(
      { userId: req.userId, rawName: String(req.body.rawText).toLowerCase().trim() },
      { $set: { foodId, foodName: food.name, confidence: 1 }, $inc: { uses: 1 } },
      { upsert: true, new: true }
    );

    // If a chart location was provided, patch that item in place.
    if (req.body.chartId) {
      const chart = await MealChart.findOne({ _id: req.body.chartId, userId: req.userId });
      if (chart) {
        const day = chart.days.find((d) => d.day === req.body.day);
        const item = day?.meals?.[req.body.meal]?.[req.body.index];
        if (item) {
          item.foodId = foodId;
          item.needsMapping = false;
          item.matchedFoodName = food.name;
          item.confidence = 1;
          chart.unmappedItems = (chart.unmappedItems || []).filter(
            (u) => !(u.day === req.body.day && u.meal === req.body.meal && u.index === req.body.index)
          );
          await chart.save();
        }
      }
    }

    return res.json({ foodId, foodName: food.name });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
