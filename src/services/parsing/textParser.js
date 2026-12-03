'use strict';

/**
 * Fallback chart parser for pasted text and CSV. Works with no Gemini key.
 * Input is validated against chartSchema before it is returned.
 */

const { extractedChartSchema, daySchema } = require('./chartSchema');
const { DAYS, MEAL_SLOTS } = require('../../utils/constants');

const DAY_ALIASES = {
  mon: 'monday',
  monday: 'monday',
  tue: 'tuesday',
  tues: 'tuesday',
  tuesday: 'tuesday',
  wed: 'wednesday',
  wednesday: 'wednesday',
  thu: 'thursday',
  thur: 'thursday',
  thurs: 'thursday',
  thursday: 'thursday',
  fri: 'friday',
  friday: 'friday',
  sat: 'saturday',
  saturday: 'saturday',
  sun: 'sunday',
  sunday: 'sunday',
};

const MEAL_ALIASES = {
  breakfast: 'breakfast',
  morning: 'breakfast',
  brunch: 'breakfast',
  lunch: 'lunch',
  afternoon: 'lunch',
  snacks: 'snacks',
  snack: 'snacks',
  teatime: 'snacks',
  evening: 'snacks',
  dinner: 'dinner',
  supper: 'dinner',
  night: 'dinner',
};

function splitLines(text) {
  return String(text || '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

function parseQuantity(prefix) {
  // Handles "2 roti", "1 cup curd", "1/2 katori dal", "1.5 glass milk".
  const m = prefix.match(/^\s*(\d+(?:\.\d+)?)(?:\s*(cup|glass|katori|bowl|plate|piece|pcs|slice|egg|serving))?/i);
  if (!m) return { quantity: 1, unit: 'serving' };
  return {
    quantity: Number(m[1]),
    unit: (m[2] || 'serving').toLowerCase(),
  };
}

/** Split "2 roti, 1 cup curd" into item objects. */
function splitItems(text) {
  return String(text || '')
    .split(/[,;•·\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const q = parseQuantity(s);
      const rawText = s.replace(/^\s*[\d./\s]+\s*/, '').replace(/^(cup|glass|katori|bowl|plate|piece|pcs|slice|serving)\s*/i, '').trim();
      return { rawText: rawText || s, quantity: q.quantity, unit: q.unit };
    });
}

/**
 * Parse a line-oriented chart:
 *   Monday
 *   Breakfast: 2 roti, 1 cup curd
 *   Lunch: 1 katori rice, 1 bowl dal
 *   ...
 * Blank lines and unknown day headers are tolerated.
 */
function parseTextChart(text) {
  const days = [];
  let current = null;

  for (const line of splitLines(text)) {
    const dayHit = Object.keys(DAY_ALIASES).find((alias) => line.toLowerCase().startsWith(alias));
    if (dayHit) {
      current = { day: DAY_ALIASES[dayHit], meals: { breakfast: [], lunch: [], snacks: [], dinner: [] } };
      days.push(current);
      continue;
    }

    const mealHit = MEAL_SLOTS.find((slot) => line.toLowerCase().startsWith(slot + ':')) ||
      Object.keys(MEAL_ALIASES).find((alias) => line.toLowerCase().startsWith(alias + ':'));
    if (mealHit && current) {
      const slot = MEAL_ALIASES[mealHit] || mealHit;
      const after = line.slice(line.indexOf(':') + 1);
      current.meals[slot].push(...splitItems(after));
      continue;
    }

    // Bare line inside a day: treat as the last meal slot (if any) or skip.
    if (current) {
      const slots = MEAL_SLOTS.filter((s) => current.meals[s].length);
      const last = slots[slots.length - 1];
      if (last) current.meals[last].push(...splitItems(line));
    }
  }

  return { days };
}

/** Parse CSV: day,meal,item,quantity (header optional). */
function parseCsvChart(csv) {
  const rows = splitLines(csv).filter((l) => l.trim());
  const days = DAYS.map((day) => ({ day, meals: { breakfast: [], lunch: [], snacks: [], dinner: [] } }));
  const dayIndex = new Map(DAYS.map((d, i) => [d, i]));

  rows.forEach((row, i) => {
    if (i === 0 && /^day\s*,/i.test(row)) return; // header
    const [dayRaw, mealRaw, itemRaw, qtyRaw] = row.split(',').map((c) => c.trim());
    const day = DAY_ALIASES[dayRaw.toLowerCase()] || dayIndex.get(dayRaw.toLowerCase());
    const meal = MEAL_ALIASES[(mealRaw || '').toLowerCase()] || mealRaw.toLowerCase();
    if (!day || !MEAL_SLOTS.includes(meal) || !itemRaw) return;
    const quantity = Number(qtyRaw) || 1;
    days[dayIndex.get(day)].meals[meal].push({ rawText: itemRaw, quantity, unit: 'serving' });
  });

  return { days: days.filter((d) => MEAL_SLOTS.some((s) => d.meals[s].length)) };
}

/** Public entry: parse text/CSV then schema-validate. */
function parseChart(text, format = 'text') {
  const raw = format === 'csv' ? parseCsvChart(text) : parseTextChart(text);
  const result = extractedChartSchema.safeParse(raw);
  if (!result.success) {
    const err = new Error('Could not parse chart text');
    err.code = 'PARSE_ERROR';
    err.details = result.error.issues;
    throw err;
  }
  return result.data;
}

module.exports = { parseChart, parseTextChart, parseCsvChart, splitItems, DAY_ALIASES, MEAL_ALIASES };
