'use strict';

/**
 * "What's lacking" panel: shortfall amounts plus concrete, hostel-realistic
 * fixes ranked by nutrient-per-calorie density.
 */

const { NUTRIENT_KEYS } = require('../../utils/constants');
const { shortfallList, round1 } = require('./analyze');

/**
 * Candidate fixes. `foodId` lets the caller resolve against the live catalog;
 * the static list here is a fallback so the panel works even before seeding.
 * density = nutrient amount per 100 kcal of the food.
 */
const FIX_CATALOG = [
  { food: 'boiled egg', nutrients: { protein: 6, vitB12: 0.6, vitD: 1.2, zinc: 0.6, iron: 0.9 }, kcal: 70, cost: 'low', buy: 'canteen egg stall / milk booth' },
  { food: 'curd (1 cup)', nutrients: { protein: 4, calcium: 120, vitB12: 0.4 }, kcal: 100, cost: 'low', buy: 'mess / hostel dairy' },
  { food: 'milk (1 glass)', nutrients: { protein: 4, calcium: 150, vitB12: 0.3, vitD: 0.5 }, kcal: 100, cost: 'low', buy: 'dairy booth' },
  { food: 'sprouted moong (1 bowl)', nutrients: { protein: 7, iron: 2.5, fiber: 3, folate: 60 }, kcal: 120, cost: 'low', buy: 'mess sprouts / canteen' },
  { food: 'soya chunks (1 katori cooked)', nutrients: { protein: 12, iron: 3, fiber: 3, folate: 80 }, kcal: 140, cost: 'low', buy: 'mess soya dish / market' },
  { food: 'banana', nutrients: { potassium: 120, vitB12: 0, fiber: 1 }, kcal: 90, cost: 'low', buy: 'campus fruit shop' },
  { food: 'guava', nutrients: { vitC: 80, fiber: 2 }, kcal: 40, cost: 'low', buy: 'campus fruit shop' },
  { food: 'peanuts (roasted, 1 handful)', nutrients: { protein: 4, zinc: 1, magnesium: 30, fat: 4 }, kcal: 80, cost: 'low', buy: 'canteen namkeen' },
  { food: 'paneer (1 katori)', nutrients: { protein: 7, calcium: 120, vitB12: 0.4 }, kcal: 110, cost: 'medium', buy: 'mess paneer dish / market' },
  { food: 'leafy greens sabzi (1 bowl)', nutrients: { iron: 2, vitA: 100, folate: 40, fiber: 1 }, kcal: 60, cost: 'low', buy: 'mess sabzi' },
  { food: 'dates (2 pieces)', nutrients: { iron: 1, potassium: 150, fiber: 1 }, kcal: 60, cost: 'low', buy: 'canteen dry fruits' },
  { food: 'fortified cereal bowl', nutrients: { iron: 2, folate: 40, fiber: 2 }, kcal: 120, cost: 'medium', buy: 'canteen cornflakes' },
];

/**
 * Build the gap panel for one day/week of totals.
 * Returns { shortfalls: [...], fixes: [...] } where fixes are ranked by
 * (nutrient density per kcal, then cost) for the worst shortfall nutrients.
 */
function buildGapPanel(totals, targets, options = {}) {
  const comparison = options.comparison || null;
  const cmp =
    comparison ||
    Object.fromEntries(
      NUTRIENT_KEYS.map((k) => {
        const target = Number(targets[k]) || 0;
        const value = Number(totals[k]) || 0;
        return [k, { key: k, value, target, pct: target > 0 ? value / target : null, status: target > 0 && value / target < 0.7 ? 'low' : 'ok' }];
      })
    );

  const shortfalls = shortfallList(cmp);
  const worstKeys = shortfalls.slice(0, 3).map((s) => s.key);

  const ranked = FIX_CATALOG.map((fix) => {
    let score = 0;
    for (const k of worstKeys) {
      const density = (fix.nutrients[k] || 0) / (fix.kcal || 1);
      score += density;
    }
    return {
      food: fix.food,
      buy: fix.buy,
      cost: fix.cost,
      nutrients: fix.nutrients,
      kcal: fix.kcal,
      score: round1(score * 100),
    };
  })
    .filter((f) => f.score > 0)
    .sort((a, b) => b.score - a.score || (a.cost === 'low' ? -1 : 1));

  return {
    shortfalls: shortfalls.slice(0, 6),
    fixes: ranked.slice(0, options.limit || 6),
  };
}

module.exports = { buildGapPanel, FIX_CATALOG };
