'use strict';

/**
 * Assemble what a user actually ate on a given date:
 *   weekly template (active chart) → day by weekday
 *   + DayOverride (skipped meals, removed items, added items)
 *   + FoodLog extras
 * Every item ends up with a nutrients snapshot, resolved at assembly time so
 * catalog edits never rewrite history.
 */

const { DAYS, MEAL_SLOTS, NUTRIENT_KEYS } = require('../../utils/constants');
const MealChart = require('../../models/MealChart');
const DayOverride = require('../../models/DayOverride');
const FoodLog = require('../../models/FoodLog');
const Food = require('../../models/Food');
const { round1 } = require('./analyze');

function weekdayKey(dateStr) {
  // Date in local time; getDay(): 0=Sunday
  const d = new Date(`${dateStr}T00:00:00`);
  return ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][d.getDay()];
}

/** Look up foods once, by id. */
async function foodsByIds(ids) {
  const map = new Map();
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length) {
    const docs = await Food.find({ _id: { $in: unique } }).lean();
    for (const doc of docs) map.set(String(doc._id), doc);
  }
  return map;
}

function scaleNutrients(foodNutrients, quantity) {
  const out = {};
  for (const k of NUTRIENT_KEYS) out[k] = round1((Number(foodNutrients?.[k]) || 0) * quantity);
  return out;
}

/**
 * Build the effective day plan for one date.
 * Returns { date, weekday, meals: { slot: [ {rawText, quantity, unit, foodId, nutrients} ] },
 *           skipped: [...], notes }
 */
async function buildDayPlan(userId, date, overrides = null, foodMap = null) {
  const weekday = weekdayKey(date);

  const chart = await MealChart.findOne({ userId, status: 'active' }).lean();
  const dayTemplate = chart?.days?.find((d) => d.day === weekday) || null;

  const override = overrides?.find((o) => o.date === date) || null;
  const skipped = new Set(override?.skippedMeals || []);
  const removed = new Set(
    (override?.removedItems || []).map((r) => `${r.meal}:${r.index}`)
  );

  const meals = {};
  for (const slot of MEAL_SLOTS) {
    if (skipped.has(slot)) {
      meals[slot] = [];
      continue;
    }
    const templateItems = (dayTemplate?.meals?.[slot] || []).map((item, index) => {
      if (removed.has(`${slot}:${index}`)) return null;
      const food = item.foodId ? (foodMap?.get(String(item.foodId)) || null) : null;
      return {
        rawText: item.rawText,
        quantity: Number(item.quantity) || 1,
        unit: item.unit || 'serving',
        foodId: item.foodId || null,
        nutrients: food ? scaleNutrients(food.nutrients, Number(item.quantity) || 1) : null,
      };
    }).filter(Boolean);

    const added = (override?.addedItems || [])
      .filter((a) => a.meal === slot)
      .map((a) => {
        const food = a.foodId ? (foodMap?.get(String(a.foodId)) || null) : null;
        return {
          rawText: a.rawText,
          quantity: Number(a.quantity) || 1,
          unit: a.unit || 'serving',
          foodId: a.foodId || null,
          nutrients: food ? scaleNutrients(food.nutrients, Number(a.quantity) || 1) : null,
        };
      });

    meals[slot] = [...templateItems, ...added];
  }

  // Extras from FoodLog (outside-mess items)
  const log = await FoodLog.findOne({ userId, date }).lean();
  const extras = (log?.entries || []).map((e) => ({
    rawText: e.rawText || '',
    quantity: Number(e.quantity) || 1,
    unit: e.unit || 'serving',
    foodId: e.foodId || null,
    nutrients: e.nutrientsSnapshot || null,
  }));

  return { date, weekday, meals, extras, skipped: [...skipped], chartId: chart?._id || null };
}

/** Flatten a day plan into a list of nutrient-bearing items. */
function flattenItems(plan) {
  const items = [];
  for (const slot of MEAL_SLOTS) {
    for (const item of plan.meals[slot] || []) items.push(item);
  }
  for (const item of plan.extras || []) items.push(item);
  return items.filter((i) => i.nutrients);
}

/** Totals for one day plan. */
function dayTotals(plan) {
  const totals = {};
  for (const k of NUTRIENT_KEYS) totals[k] = 0;
  for (const item of flattenItems(plan)) {
    for (const k of NUTRIENT_KEYS) totals[k] += Number(item.nutrients[k]) || 0;
  }
  for (const k of NUTRIENT_KEYS) totals[k] = round1(totals[k]);
  return totals;
}

/**
 * Weekly analysis: for each of the last 7 days ending at `endDate`, build the
 * plan, total it, and average. Also returns per-day detail for charts.
 */
async function weeklyAnalysis(userId, endDate, overrides = null) {
  const dates = [];
  const end = new Date(`${endDate}T00:00:00`);
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    dates.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  }

  const allFoodIds = new Set();
  const plans = [];
  for (const date of dates) {
    const plan = await buildDayPlan(userId, date, overrides);
    plans.push(plan);
    for (const slot of MEAL_SLOTS) {
      for (const item of plan.meals[slot] || []) if (item.foodId) allFoodIds.add(item.foodId);
    }
    for (const item of plan.extras || []) if (item.foodId) allFoodIds.add(item.foodId);
  }

  const foodMap = await foodsByIds([...allFoodIds]);
  // Rebuild with food map applied (first pass only collected ids).
  const resolvedPlans = [];
  for (const date of dates) {
    resolvedPlans.push(await buildDayPlan(userId, date, overrides, foodMap));
  }

  const days = resolvedPlans.map((plan) => ({
    date: plan.date,
    weekday: plan.weekday,
    totals: dayTotals(plan),
    itemCount: flattenItems(plan).length,
    skipped: plan.skipped,
  }));

  const weeklyTotals = {};
  for (const k of NUTRIENT_KEYS) weeklyTotals[k] = round1(days.reduce((s, d) => s + d.totals[k], 0) / 7);

  return { endDate, days, weeklyTotals };
}

module.exports = { buildDayPlan, flattenItems, dayTotals, weeklyAnalysis, weekdayKey, foodsByIds, scaleNutrients };
