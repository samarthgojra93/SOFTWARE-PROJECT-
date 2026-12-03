'use strict';

/**
 * Fuzzy matching of chart item text to catalog foods.
 * Priority: remembered user mapping > alias exact > token-overlap score >
 * prefix match. Unknown items come back with needsMapping: true.
 */

const { DAYS, MEAL_SLOTS } = require('../../utils/constants');

function normalize(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(str) {
  return normalize(str).split(' ').filter(Boolean);
}

/** Jaccard-ish token overlap between two normalized strings. */
function tokenScore(a, b) {
  const ta = new Set(tokenize(a));
  const tb = new Set(tokenize(b));
  if (!ta.size || !tb.size) return 0;
  let hit = 0;
  for (const t of ta) if (tb.has(t)) hit += 1;
  return hit / Math.max(ta.size, tb.size);
}

/**
 * Match one raw item string against a list of Food docs.
 * Returns { food, confidence } or { food: null, confidence: 0 }.
 */
function matchItem(rawText, foods, userMapping = null) {
  const q = normalize(rawText);
  if (!q) return { food: null, confidence: 0 };

  // 1. Remembered mapping wins outright.
  if (userMapping && userMapping.rawName === q) {
    const byId = foods.find((f) => String(f._id) === String(userMapping.foodId));
    if (byId) return { food: byId, confidence: 1 };
  }

  let best = null;
  let bestScore = 0;

  for (const food of foods) {
    const name = normalize(food.name);
    const aliases = (food.aliases || []).map(normalize);

    // Exact name or alias hit.
    if (name === q || aliases.includes(q)) {
      return { food, confidence: 1 };
    }

    // Full name contains the query, or query contains the full name.
    if (name.includes(q) || q.includes(name)) {
      const score = 0.95 * (name.includes(q) ? q.length / name.length : name.length / q.length);
      if (score > bestScore) {
        bestScore = score;
        best = { food, confidence: round2(score) };
      }
    }

    // Token overlap against name + aliases.
    const aliasText = [name, ...aliases].join(' ');
    const overlap = tokenScore(q, aliasText);
    if (overlap > bestScore) {
      bestScore = overlap;
      best = { food, confidence: round2(overlap) };
    }

    // Prefix match on the first alias/word.
    for (const candidate of [name, ...aliases]) {
      if (candidate.startsWith(q) || q.startsWith(candidate)) {
        const score = 0.8 * (candidate.startsWith(q) ? q.length / candidate.length : candidate.length / q.length);
        if (score > bestScore) {
          bestScore = score;
          best = { food, confidence: round2(score) };
        }
        break;
      }
    }
  }

  return best || { food: null, confidence: 0 };
}

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Resolve every item of a chart against the catalog + remembered mappings.
 * chart: { days: [{ day, meals: { slot: [ {rawText, quantity, unit} ] } }] }
 * Returns { resolvedDays, unmapped } where each item gains foodId/needsMapping.
 */
function resolveChart(chart, foods, mappings = []) {
  const mapByRaw = new Map(mappings.map((m) => [normalize(m.rawName), m]));
  const unmapped = [];

  const resolvedDays = (chart.days || []).map((day) => {
    const meals = {};
    for (const slot of MEAL_SLOTS) {
      meals[slot] = (day.meals?.[slot] || []).map((item, index) => {
        const mapping = mapByRaw.get(normalize(item.rawText)) || null;
        const { food, confidence } = matchItem(item.rawText, foods, mapping);
        const needsMapping = !food;
        const resolved = {
          rawText: String(item.rawText || '').slice(0, 120),
          quantity: Number(item.quantity) || 1,
          unit: String(item.unit || 'serving').slice(0, 30),
          foodId: food ? String(food._id) : null,
          matchedFoodName: food ? food.name : null,
          needsMapping,
          confidence: confidence || null,
        };
        if (needsMapping) {
          unmapped.push({ day: day.day, meal: slot, index, rawText: resolved.rawText });
        }
        return resolved;
      });
    }
    return { day: day.day, meals };
  });

  return { resolvedDays, unmapped };
}

module.exports = { normalize, tokenize, tokenScore, matchItem, resolveChart };
