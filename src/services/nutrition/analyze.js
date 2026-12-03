'use strict';

/**
 * Deterministic analysis: totals vs targets, per-nutrient status, and the
 * "what's lacking" gap panel. No LLM, no randomness — same input, same output.
 */

const {
  NUTRIENT_KEYS,
  NUTRIENT_UNITS,
  NUTRIENT_LABELS,
  NUTRIENT_DIRECTION,
  STATUS,
} = require('../../utils/constants');

const round1 = (n) => Math.round(n * 10) / 10;

function emptyTotals() {
  const t = {};
  for (const k of NUTRIENT_KEYS) t[k] = 0;
  return t;
}

/** Sum a list of items, each with a `nutrients` object. */
function sumNutrients(items) {
  const totals = emptyTotals();
  for (const item of items || []) {
    const n = item?.nutrients || {};
    for (const k of NUTRIENT_KEYS) {
      totals[k] += Number(n[k]) || 0;
    }
  }
  for (const k of NUTRIENT_KEYS) totals[k] = round1(totals[k]);
  return totals;
}

/**
 * Status per nutrient.
 *   'low'      < 70% of target
 *   'close'    70-100%
 *   'target'   100-130%
 *   'over'     > 130% (or above limit for 'limit' nutrients)
 */
function statusFor(key, value, target) {
  const direction = NUTRIENT_DIRECTION[key] || 'min';
  if (direction === 'limit') {
    if (value <= target) return 'target';
    const overPct = value / target;
    return overPct > STATUS.TARGET_MAX ? 'over' : 'close';
  }
  if (direction === 'neutral') return 'neutral';
  if (target <= 0) return 'neutral';
  const pct = value / target;
  if (pct < STATUS.LOW_MAX) return 'low';
  if (pct < STATUS.CLOSE_MAX) return 'close';
  if (pct <= STATUS.TARGET_MAX) return 'target';
  return 'over';
}

/** Per-nutrient { value, target, pct, status } keyed by nutrient. */
function compareTotals(totals, targets) {
  const out = {};
  for (const k of NUTRIENT_KEYS) {
    const value = Number(totals[k]) || 0;
    const target = Number(targets[k]) || 0;
    const pct = target > 0 ? value / target : null;
    out[k] = {
      key: k,
      label: NUTRIENT_LABELS[k] || k,
      unit: NUTRIENT_UNITS[k] || '',
      value,
      target,
      pct: pct === null ? null : round1(pct * 100),
      status: statusFor(k, value, target),
    };
  }
  return out;
}

/**
 * Rank shortfalls by severity, then by how fixable they are.
 * Returns [{ key, label, unit, value, target, missing, pct, status, fixes: [...] }]
 * `fixes` comes from the caller (gap panel service) so this stays pure.
 */
function shortfallList(comparison) {
  return NUTRIENT_KEYS.filter((k) => NUTRIENT_DIRECTION[k] === 'min')
    .map((k) => comparison[k])
    .filter((c) => c && c.status === 'low' || c && c.status === 'close')
    .map((c) => ({
      ...c,
      missing: c.target > 0 ? round1(Math.max(0, c.target - c.value)) : 0,
    }))
    .sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0));
}

module.exports = { emptyTotals, sumNutrients, compareTotals, statusFor, shortfallList, round1 };
