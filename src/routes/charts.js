'use strict';

const express = require('express');
const DayOverride = require('../models/DayOverride');
const MealChart = require('../models/MealChart');
const Food = require('../models/Food');
const Mapping = require('../models/Mapping');
const { requireAuth } = require('../middleware/auth');
const { uploadLimiter } = require('../middleware/limiters');
const { upload } = require('../middleware/upload');
const { parseBody, z } = require('../utils/validate');
const { badRequest, notFound, forbidden } = require('../utils/errors');
const { parseChart } = require('../services/parsing/textParser');
const { extractFromBytes, isConfigured } = require('../services/parsing/geminiExtractor');
const { resolveChart } = require('../services/matching/fuzzyMatch');
const { DAYS, MEAL_SLOTS } = require('../utils/constants');

const router = express.Router();

const daySchemaLite = z.object({
  day: z.enum(DAYS),
  meals: z.object({
    breakfast: z.array(z.any()).default([]),
    lunch: z.array(z.any()).default([]),
    snacks: z.array(z.any()).default([]),
    dinner: z.array(z.any()).default([]),
  }),
});

/** Upload image/PDF → extract via Gemini (or fail if unconfigured). */
router.post('/upload', requireAuth, uploadLimiter(), upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return next(badRequest('No file provided'));
    if (!isConfigured()) {
      return next(badRequest('Gemini is not configured on this server; use text or CSV upload'));
    }

    const base64 = req.file.buffer.toString('base64');
    let extracted;
    try {
      extracted = await extractFromBytes({
        base64Data: base64,
        mimeType: req.file.mimetype,
      });
    } catch (err) {
      if (err.code === 'GEMINI_DISABLED') return next(badRequest(err.message));
      return next(err);
    }

    const chart = await MealChart.create({
      userId: req.userId,
      name: `Chart from ${req.file.originalname || 'upload'}`,
      source: req.file.mimetype.startsWith('image/') ? 'image' : 'pdf',
      status: 'draft',
      days: extracted.days,
      notes: extracted.notes || '',
    });

    return res.status(201).json({ chart, needsReview: true });
  } catch (err) {
    return next(err);
  }
});

/** Paste text / CSV → parse server-side → draft chart for review. */
router.post('/extract-text', requireAuth, uploadLimiter(), parseBody(z.object({ text: z.string().min(1).max(50000), format: z.enum(['text', 'csv']).default('text') })), async (req, res, next) => {
  try {
    let parsed;
    try {
      parsed = parseChart(req.body.text, req.body.format);
    } catch (err) {
      return next(badRequest(err.message));
    }

    const chart = await MealChart.create({
      userId: req.userId,
      name: 'Chart from text',
      source: req.body.format === 'csv' ? 'csv' : 'text',
      status: 'draft',
      days: parsed.days,
    });

    return res.status(201).json({ chart, needsReview: true });
  } catch (err) {
    return next(err);
  }
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const charts = await MealChart.find({ userId: req.userId }).sort({ createdAt: -1 }).lean();
    return res.json({ charts });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const chart = await MealChart.findOne({ _id: req.params.id, userId: req.userId }).lean();
    if (!chart) return next(notFound('Chart not found'));
    return res.json({ chart });
  } catch (err) {
    return next(err);
  }
});

/**
 * Save the reviewed grid. The client sends the edited days; we re-resolve
 * against the catalog so unmapped items are recomputed, then require the user
 * to explicitly activate it.
 */
router.patch('/:id', requireAuth, parseBody(z.object({ name: z.string().max(80).optional(), days: z.array(daySchemaLite).min(1).max(7), notes: z.string().max(500).optional() })), async (req, res, next) => {
  try {
    const chart = await MealChart.findOne({ _id: req.params.id, userId: req.userId });
    if (!chart) return next(notFound('Chart not found'));

    const foods = await Food.find({}).lean();
    const mappings = await Mapping.find({ userId: req.userId }).lean();
    const { resolvedDays, unmapped } = resolveChart({ days: req.body.days }, foods, mappings);

    chart.name = req.body.name || chart.name;
    chart.days = resolvedDays;
    chart.notes = req.body.notes || '';
    chart.unmappedItems = unmapped;
    chart.status = 'draft';
    await chart.save();

    return res.json({ chart, unmappedCount: unmapped.length });
  } catch (err) {
    return next(err);
  }
});

/** Mark reviewed and ready to activate. */
router.post('/:id/review', requireAuth, async (req, res, next) => {
  try {
    const chart = await MealChart.findOne({ _id: req.params.id, userId: req.userId });
    if (!chart) return next(notFound('Chart not found'));
    chart.status = 'reviewed';
    await chart.save();
    return res.json({ chart });
  } catch (err) {
    return next(err);
  }
});

/** Activate: deactivate any other active chart for this user, then set this one. */
router.post('/:id/activate', requireAuth, async (req, res, next) => {
  try {
    const chart = await MealChart.findOne({ _id: req.params.id, userId: req.userId });
    if (!chart) return next(notFound('Chart not found'));
    if (chart.status !== 'reviewed') return next(badRequest('Chart must be reviewed before activation'));

    await MealChart.updateMany({ userId: req.userId, status: 'active' }, { $set: { status: 'reviewed' } });
    chart.status = 'active';
    await chart.save();

    return res.json({ chart });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const chart = await MealChart.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!chart) return next(notFound('Chart not found'));
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

/** Per-day override: skip meals, remove items, add items. */
router.patch('/overrides/:date', requireAuth, parseBody(z.object({
  skippedMeals: z.array(z.enum(MEAL_SLOTS)).max(4).default([]),
  removedItems: z.array(z.object({ day: z.string(), meal: z.string(), index: z.number(), rawText: z.string() })).max(50).default([]),
  addedItems: z.array(z.object({
    meal: z.enum([...MEAL_SLOTS, 'extra']).default('extra'),
    rawText: z.string().min(1).max(120),
    foodId: z.string().nullable().optional(),
    quantity: z.number().min(0.01).max(5000).default(1),
    unit: z.string().max(30).default('serving'),
    needsMapping: z.boolean().default(true),
    matchedFoodName: z.string().max(120).nullable().optional(),
  })).max(50).default([]),
})), async (req, res, next) => {
  try {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(req.params.date)) return next(badRequest('Date must be YYYY-MM-DD'));

    const override = await DayOverride.findOneAndUpdate(
      { userId: req.userId, date: req.params.date },
      { $set: { userId: req.userId, date: req.params.date, ...req.body } },
      { upsert: true, new: true, runValidators: true }
    );
    return res.json({ override });
  } catch (err) {
    return next(err);
  }
});

router.get('/overrides/:date', requireAuth, async (req, res, next) => {
  try {
    const override = await DayOverride.findOne({ userId: req.userId, date: req.params.date }).lean();
    return res.json({ override });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
