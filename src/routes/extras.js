'use strict';

const express = require('express');
const FoodLog = require('../models/FoodLog');
const Food = require('../models/Food');
const { requireAuth } = require('../middleware/auth');
const { parseBody, z } = require('../utils/validate');
const { badRequest, notFound } = require('../utils/errors');
const { isValidDate } = require('../utils/tz');
const { NUTRIENT_KEYS } = require('../utils/constants');

const router = express.Router();

const entrySchema = z.object({
  meal: z.enum(['breakfast', 'lunch', 'snacks', 'dinner', 'extra']).default('extra'),
  rawText: z.string().max(120).default(''),
  foodId: z.string().nullable().optional(),
  quantity: z.number().min(0.01).max(5000),
  unit: z.string().max(30).default('serving'),
  nutrientsSnapshot: z.record(z.number()).optional(),
  notes: z.string().max(200).default(''),
});

router.post('/', requireAuth, parseBody(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), entries: z.array(entrySchema).min(1).max(20) })), async (req, res, next) => {
  try {
    if (!isValidDate(req.body.date)) return next(badRequest('date must be YYYY-MM-DD'));

    const entries = req.body.entries.map((e) => {
      if (e.foodId) return e;
      return e;
    });

    // Resolve snapshots from the catalog when a foodId is given and snapshot missing.
    for (const e of entries) {
      if (e.foodId && !e.nutrientsSnapshot) {
        const food = await Food.findOne({ _id: e.foodId, $or: [{ userId: null }, { userId: req.userId }] }).lean();
        if (food) {
          e.nutrientsSnapshot = {};
          for (const k of NUTRIENT_KEYS) e.nutrientsSnapshot[k] = Number(food.nutrients[k] || 0) * e.quantity;
        }
      }
    }

    const log = await FoodLog.findOneAndUpdate(
      { userId: req.userId, date: req.body.date },
      { $push: { entries: { $each: entries } } },
      { upsert: true, new: true, runValidators: true }
    );
    return res.status(201).json({ log });
  } catch (err) {
    return next(err);
  }
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const filter = { userId: req.userId };
    if (from) filter.date = { ...(filter.date || {}), $gte: from };
    if (to) filter.date = { ...(filter.date || {}), $lte: to };
    const logs = await FoodLog.find(filter).sort({ date: 1 }).lean();
    return res.json({ logs });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const log = await FoodLog.findOne({ _id: req.params.id, userId: req.userId });
    if (!log) return next(notFound('Entry not found'));
    log.entries.pull({ _id: req.params.id });
    await log.save();
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
