'use strict';

const express = require('express');
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');
const { parseBody, z } = require('../utils/validate');
const { badRequest, forbidden } = require('../utils/errors');
const { suggestTargets, adjustForTrainingDay, normalizeTargets } = require('../services/nutrition/targets');
const { minorFlags } = require('../services/auth');

const router = express.Router();

const profileSchema = z.object({
  sex: z.enum(['male', 'female']).nullable().optional(),
  age: z.number().min(10).max(100).nullable().optional(),
  heightCm: z.number().min(100).max(250).nullable().optional(),
  weightKg: z.number().min(20).max(400).nullable().optional(),
  activityLevel: z
    .enum(['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extra_active'])
    .nullable()
    .optional(),
  goal: z.enum(['lose', 'maintain', 'build']).nullable().optional(),
  trainingDaysPerWeek: z.number().min(0).max(7).nullable().optional(),
});

const confirmSchema = z.object({
  targets: z.record(z.number().min(0).max(100000)),
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).lean();
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({ profile: user.profile, targets: user.targets, suggestedTargets: user.suggestedTargets, targetsConfirmedAt: user.targetsConfirmedAt, isMinor: user.isMinor, prefs: user.prefs });
  } catch (err) {
    return next(err);
  }
});

router.patch('/', requireAuth, parseBody(profileSchema), async (req, res, next) => {
  try {
    const updates = {};
    for (const [k, v] of Object.entries(req.body)) {
      if (v !== undefined) updates[`profile.${k}`] = v;
    }
    const user = await User.findByIdAndUpdate(req.userId, { $set: updates }, { new: true, runValidators: true }).lean();
    if (!user) return res.status(404).json({ error: 'User not found' });

    const minor = minorFlags(user.profile).isMinor;
    await User.findByIdAndUpdate(req.userId, { isMinor: minor });

    return res.json({ profile: user.profile, isMinor: minor });
  } catch (err) {
    return next(err);
  }
});

/** Compute suggested targets from the current profile. Does not save. */
router.post('/targets/preview', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).lean();
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { targets, withheld, isMinor, bmr, tdee } = suggestTargets(user.profile || {});
    await User.findByIdAndUpdate(req.userId, { suggestedTargets: targets, isMinor });

    return res.json({ targets: normalizeTargets(targets), withheld, isMinor, bmr, tdee });
  } catch (err) {
    return next(err);
  }
});

/** Save a training-day-adjusted target set (used by the dashboard toggle). */
router.post('/targets/adjust-training', requireAuth, parseBody(z.object({ trainingDay: z.boolean() })), async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).lean();
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!user.targets) return res.status(400).json({ error: 'Confirm targets first' });

    return res.json({ targets: adjustForTrainingDay(user.targets, req.body.trainingDay) });
  } catch (err) {
    return next(err);
  }
});

/** Confirm targets — required before they become the active plan. */
router.post('/targets/confirm', requireAuth, parseBody(confirmSchema), async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).lean();
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Minors cannot confirm calorie targets; only macros/micros allowed.
    if (user.isMinor && req.body.targets && typeof req.body.targets.kcal === 'number' && req.body.targets.kcal > 0) {
      return next(forbidden('Automatic calorie targets are withheld for users under 18'));
    }

    const targets = normalizeTargets(req.body.targets);
    await User.findByIdAndUpdate(req.userId, { targets, targetsConfirmedAt: new Date() });

    return res.json({ targets, confirmed: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
