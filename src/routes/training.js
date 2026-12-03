'use strict';

const express = require('express');
const TrainingLog = require('../models/TrainingLog');
const { requireAuth } = require('../middleware/auth');
const { parseBody, z } = require('../utils/validate');
const { badRequest, notFound, forbidden } = require('../utils/errors');
const { isValidDate, dateRange } = require('../utils/tz');

const router = express.Router();

const setSchema = z.object({ reps: z.number().min(0).max(1000).default(0), weightKg: z.number().min(0).max(1000).default(0) });

const exerciseSchema = z.object({
  name: z.string().min(1).max(80),
  muscleGroup: z.enum(['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'full_body', 'cardio', 'other']).default('other'),
  sets: z.array(setSchema).max(20).default([]),
  notes: z.string().max(200).default(''),
});

const createSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  type: z.enum(['strength', 'cardio']),
  exercises: z.array(exerciseSchema).max(20).default([]),
  cardio: z.object({ activity: z.string().max(60).default('run'), durationMin: z.number().min(0).max(600).default(0), distanceKm: z.number().min(0).max(500).default(0) }).nullable().optional(),
  notes: z.string().max(300).default(''),
});

router.post('/', requireAuth, parseBody(createSchema), async (req, res, next) => {
  try {
    if (!isValidDate(req.body.date)) return next(badRequest('date must be YYYY-MM-DD'));
    if (req.body.type === 'cardio' && !req.body.cardio) return next(badRequest('Cardio entries need duration/distance'));
    const log = await TrainingLog.create({ ...req.body, userId: req.userId });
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
    const logs = await TrainingLog.find(filter).sort({ date: -1 }).lean();
    return res.json({ logs });
  } catch (err) {
    return next(err);
  }
});

router.get('/summary', requireAuth, async (req, res, next) => {
  try {
    const to = req.query.to || new Date().toISOString().slice(0, 10);
    const from = req.query.from || new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
    if (!isValidDate(from) || !isValidDate(to)) return next(badRequest('from/to must be YYYY-MM-DD'));

    const logs = await TrainingLog.find({ userId: req.userId, date: { $gte: from, $lte: to } }).lean();

    const prs = {};
    const volume = {};
    for (const log of logs) {
      for (const ex of log.exercises || []) {
        const totalVolume = ex.sets.reduce((s, set) => s + (set.reps || 0) * (set.weightKg || 0), 0);
        volume[ex.muscleGroup] = (volume[ex.muscleGroup] || 0) + totalVolume;
        for (const set of ex.sets || []) {
          const e1rm = set.weightKg * (1 + set.reps / 30);
          if (!prs[ex.name] || e1rm > prs[ex.name]) prs[ex.name] = e1rm;
        }
      }
    }

    const trainingDays = logs.length;
    return res.json({ from, to, trainingDays, prs: Object.entries(prs).map(([name, e1rm]) => ({ name, e1rm: Math.round(e1rm * 10) / 10 })), volume, logs });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', requireAuth, parseBody(createSchema.partial()), async (req, res, next) => {
  try {
    const log = await TrainingLog.findOne({ _id: req.params.id, userId: req.userId });
    if (!log) return next(notFound('Training log not found'));
    Object.assign(log, req.body);
    await log.save();
    return res.json({ log });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const log = await TrainingLog.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!log) return next(notFound('Training log not found'));
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
