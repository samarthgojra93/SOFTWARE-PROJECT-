'use strict';

/**
 * Deterministic target calculation.
 * Mifflin-St Jeor x activity factor x goal adjustment, ICMR-NIN style macros,
 * and ICMR-NIN RDA micronutrients by sex.
 *
 * Pure functions: no database, no clock, no I/O. Everything the UI shows as a
 * "suggestion" comes from here, which makes it unit-testable in isolation.
 */

const {
  RDA,
  ACTIVITY_LEVELS,
  GOALS,
  NUTRIENT_KEYS,
  PROTEIN,
  MINOR_AGE,
  TRAINING_DAY,
} = require('../../utils/constants');

const round1 = (n) => Math.round(n * 10) / 10;
const round0 = (n) => Math.round(n);

function activityFactor(level) {
  const found = ACTIVITY_LEVELS.find((a) => a.value === level);
  return found ? found.factor : 1.2;
}

function goalDelta(goal) {
  const found = GOALS.find((g) => g.value === goal);
  return found ? found.kcalDelta : 0;
}

/** Mifflin-St Jeor BMR. */
function bmr({ sex, weightKg, heightCm, age }) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === 'male' ? base + 5 : base - 161;
}

/**
 * Suggested targets for a profile.
 * Returns { targets, withheld: { calories: bool, reason } }.
 * Calories are withheld for minors; protein/macros/RDA still computed.
 */
function suggestTargets(profile = {}) {
  const sex = profile.sex === 'female' ? 'female' : 'male';
  const rda = RDA[sex];

  const weightKg = Number(profile.weightKg) || 60;
  const heightCm = Number(profile.heightCm) || 165;
  const age = Number(profile.age) || 20;
  const activity = activityFactor(profile.activityLevel);
  const delta = goalDelta(profile.goal);
  const trainingDays = Number(profile.trainingDaysPerWeek) || 0;

  const baseBmr = bmr({ sex, weightKg, heightCm, age });
  const tdee = baseBmr * activity;
  const goalKcal = tdee + delta;

  // Protein: ICMR base per kg, adjusted for goal and training load.
  let proteinPerKg = PROTEIN.basePerKg + (PROTEIN.byGoal[profile.goal] || 0);
  if (trainingDays >= PROTEIN.trainingDaysThreshold) proteinPerKg += PROTEIN.trainingBonusPerKg;
  proteinPerKg = Math.min(PROTEIN.maxPerKg, Math.max(PROTEIN.minPerKg, proteinPerKg));
  const proteinG = round1(weightKg * proteinPerKg);

  // Carbs/fat split the remaining energy after protein.
  const proteinKcal = proteinG * 4;
  const carbsG = round1((goalKcal * 0.5 - proteinKcal * 0.0) / 4); // ~50% energy from carbs
  const fatG = round1(Math.max(0.3 * weightKg, (goalKcal - proteinKcal - carbsG * 4) / 9));

  const targets = {
    kcal: round0(goalKcal),
    protein: proteinG,
    carbs: round1(carbsG),
    fat: round1(fatG),
    fiber: rda.fiber,
    iron: rda.iron,
    calcium: rda.calcium,
    vitC: rda.vitC,
    vitB12: rda.vitB12,
    vitA: rda.vitA,
    zinc: rda.zinc,
    folate: rda.folate,
    magnesium: rda.magnesium,
    vitD: rda.vitD,
    potassium: rda.potassium,
    sodium: rda.sodium,
  };

  const isMinor = age < MINOR_AGE;
  const withheld = {
    calories: isMinor,
    reason: isMinor
      ? 'Automatic calorie targets are withheld for users under 18. Confirm targets with a guardian or dietitian.'
      : '',
  };

  return { targets, withheld, isMinor, bmr: round0(baseBmr), tdee: round0(tdee) };
}

/**
 * Adjust targets for a training day (more energy + protein).
 * Used by analysis when a logged workout falls on the day being totaled.
 */
function adjustForTrainingDay(targets, trainingDay = false) {
  if (!trainingDay || !targets) return targets;
  return {
    ...targets,
    kcal: Math.round(targets.kcal * (1 + TRAINING_DAY.kcalPercent)),
    protein: Math.round(targets.protein * (1 + TRAINING_DAY.proteinPercent) * 10) / 10,
  };
}

/** Normalize a partial target object to the full key set, filling gaps with 0. */
function normalizeTargets(t) {
  const out = {};
  for (const key of NUTRIENT_KEYS) out[key] = Number(t?.[key]) || 0;
  return out;
}

module.exports = { suggestTargets, adjustForTrainingDay, normalizeTargets, bmr, activityFactor, goalDelta };
