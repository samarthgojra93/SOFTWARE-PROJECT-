'use strict';

const express = require('express');
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');
const { parseBody, z } = require('../utils/validate');
const { badRequest, notFound, forbidden } = require('../utils/errors');
const { isValidDate } = require('../utils/tz');
const { compareTotals, shortfallList, sumNutrients } = require('../services/nutrition/analyze');
const { suggestTargets, adjustForTrainingDay, normalizeTargets } = require('../services/nutrition/targets');
const { buildGapPanel } = require('../services/nutrition/gaps');
const { weeklyAnalysis, buildDayPlan, flattenItems, dayTotals, foodsByIds } = require('../services/nutrition/plan');
const TrainingLog = require('../models/TrainingLog');
const DayOverride = require('../models/DayOverride');

const router = express.Router();

function getEffectiveTargets(user, trainingDay) {
  if (!user.targets) return null;
  return adjustForTrainingDay(normalizeTargets(user.targets), trainingDay);
}

async function hadTraining(userId, date) {
  const log = await TrainingLog.findOne({ userId, date });
  return Boolean(log);
}

router.get('/daily', requireAuth, async (req, res, next) => {
  try {
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    if (!isValidDate(date)) return next(badRequest('date must be YYYY-MM-DD'));

    const user = await User.findById(req.userId).lean();
    if (!user) return next(notFound('User not found'));

    const overrides = await DayOverride.find({ userId: req.userId, date: { $lte: date } }).lean();
    const plan = await buildDayPlan(req.userId, date, overrides);
    const items = flattenItems(plan);
    const totals = sumNutrients(items.map((i) => ({ nutrients: i.nutrients })));

    const trainingDay = await hadTraining(req.userId, date);
    const targets = getEffectiveTargets(user, trainingDay) || normalizeTargets({});

    const comparison = compareTotals(totals, targets);
    const gaps = buildGapPanel(totals, targets);

    return res.json({
      date,
      weekday: plan.weekday,
      plan,
      totals,
      targets,
      comparison,
      gaps,
      trainingDay,
      minor: user.isMinor,
      estimated: true,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/weekly', requireAuth, async (req, res, next) => {
  try {
    const endDate = req.query.date || new Date().toISOString().slice(0, 10);
    if (!isValidDate(endDate)) return next(badRequest('date must be YYYY-MM-DD'));

    const user = await User.findById(req.userId).lean();
    if (!user) return next(notFound('User not found'));

    const overrides = await DayOverride.find({ userId: req.userId }).lean();
    const result = await weeklyAnalysis(req.userId, endDate, overrides);

    const targets = getEffectiveTargets(user, false) || normalizeTargets({});
    const comparison = compareTotals(result.weeklyTotals, targets);
    const gaps = buildGapPanel(result.weeklyTotals, targets);

    return res.json({
      endDate,
      ...result,
      targets,
      comparison,
      gaps,
      minor: user.isMinor,
      estimated: true,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/history', requireAuth, async (req, res, next) => {
  try {
    const from = req.query.from || new Date(Date.now() - 13 * 864e5).toISOString().slice(0, 10);
    const to = req.query.to || new Date().toISOString().slice(0, 10);
    if (!isValidDate(from) || !isValidDate(to)) return next(badRequest('from/to must be YYYY-MM-DD'));

    const overrides = await DayOverride.find({ userId: req.userId, date: { $gte: from, $lte: to } }).lean();
    const out = [];
    let cur = from;
    while (cur <= to) {
      const plan = await buildDayPlan(req.userId, cur, overrides);
      out.push({ date: cur, totals: dayTotals(plan), itemCount: flattenItems(plan).length });
      const d = new Date(`${cur}T00:00:00`);
      d.setDate(d.getDate() + 1);
      cur = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    return res.json({ days: out });
  } catch (err) {
    return next(err);
  }
});

router.get('/gaps', requireAuth, async (req, res, next) => {
  try {
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    if (!isValidDate(date)) return next(badRequest('date must be YYYY-MM-DD'));

    const user = await User.findById(req.userId).lean();
    if (!user) return next(notFound('User not found'));

    const overrides = await DayOverride.find({ userId: req.userId, date: { $lte: date } }).lean();
    const plan = await buildDayPlan(req.userId, date, overrides);
    const totals = dayTotals(plan);
    const targets = getEffectiveTargets(user, false) || normalizeTargets({});
    const gaps = buildGapPanel(totals, targets);

    return res.json({ date, gaps, totals, estimated: true });
  } catch (err) {
    return next(err);
  }
});

/**
 * Consent-based Gemini explanation. Numbers come from our deterministic code;
 * the LLM only rephrases. Requires prefs.consentAiExplanation.
 */
router.post('/explain', requireAuth, parseBody(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), text: z.string().max(2000).optional() })), async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).lean();
    if (!user) return next(notFound('User not found'));
    if (!user.prefs?.consentAiExplanation) return next(forbidden('Enable AI explanation consent in Settings'));

    const overrides = await DayOverride.find({ userId: req.userId, date: { $lte: req.body.date } }).lean();
    const plan = await buildDayPlan(req.userId, req.body.date, overrides);
    const totals = dayTotals(plan);
    const targets = getEffectiveTargets(user, false) || normalizeTargets({});
    const comparison = compareTotals(totals, targets);
    const gaps = buildGapPanel(totals, targets);

    let explanation = '';
    const { isConfigured, extractFromBytes } = require('../services/parsing/geminiExtractor');
    if (isConfigured()) {
      try {
        const { signToken } = require('../utils/jwt');
        // Explanation prompt only carries totals, never raw item text.
        const payload = { date: req.body.date, totals, targets, gaps: gaps.shortfalls.slice(0, 5) };
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || 'gemini-2.5-flash'}:generateContent`;
        const r = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `You are a friendly nutrition assistant for a hostel student. Explain these daily totals vs targets in 2-3 short sentences, plain language, no numbers beyond those given, and always say values are estimates. Totals: ${JSON.stringify(payload)}. Do not give medical advice.`,
                  },
                ],
              },
            ],
            generationConfig: { temperature: 0.4 },
          }),
        });
        if (r.ok) {
          const j = await r.json();
          explanation = j?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
        }
      } catch {
        explanation = '';
      }
    } else {
      explanation = 'AI explanation is disabled (no Gemini key configured). Numbers below come from our deterministic calculator.';
    }

    return res.json({ date: req.body.date, totals, comparison, explanation, estimated: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
