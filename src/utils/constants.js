'use strict';

/**
 * Shared domain constants.
 *
 * Everything nutrition-related flows through these keys, so adding a nutrient
 * or a meal slot is a one-line change here (plus the RDA table and the seed
 * data) rather than a hunt through routes and components.
 *
 * Units (per standard serving unless noted):
 *   kcal      kcal
 *   protein   g
 *   carbs     g
 *   fat       g
 *   fiber     g
 *   iron      mg
 *   calcium   mg
 *   vitC      mg
 *   vitB12    µg
 *   vitA      µg RAE
 *   zinc      mg
 *   folate    µg DFE
 *   magnesium mg
 *   vitD      µg
 *   potassium mg
 *   sodium    mg
 */

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const MEAL_SLOTS = ['breakfast', 'lunch', 'snacks', 'dinner'];

const NUTRIENT_KEYS = [
  'kcal',
  'protein',
  'carbs',
  'fat',
  'fiber',
  'iron',
  'calcium',
  'vitC',
  'vitB12',
  'vitA',
  'zinc',
  'folate',
  'magnesium',
  'vitD',
  'potassium',
  'sodium',
];

const NUTRIENT_UNITS = {
  kcal: 'kcal',
  protein: 'g',
  carbs: 'g',
  fat: 'g',
  fiber: 'g',
  iron: 'mg',
  calcium: 'mg',
  vitC: 'mg',
  vitB12: 'µg',
  vitA: 'µg RAE',
  zinc: 'mg',
  folate: 'µg DFE',
  magnesium: 'mg',
  vitD: 'µg',
  potassium: 'mg',
  sodium: 'mg',
};

const NUTRIENT_LABELS = {
  kcal: 'Calories',
  protein: 'Protein',
  carbs: 'Carbohydrates',
  fat: 'Fat',
  fiber: 'Fiber',
  iron: 'Iron',
  calcium: 'Calcium',
  vitC: 'Vitamin C',
  vitB12: 'Vitamin B12',
  vitA: 'Vitamin A',
  zinc: 'Zinc',
  folate: 'Folate',
  magnesium: 'Magnesium',
  vitD: 'Vitamin D',
  potassium: 'Potassium',
  sodium: 'Sodium',
};

/**
 * ICMR-NIN 2020 style RDA reference values for adults 18-49, sedentary.
 * These are planning estimates, not medical targets. `protein` is expressed
 * as g/kg body weight and resolved per user by targets.js.
 *
 * direction: 'min' = meet or exceed; 'limit' = stay under.
 */
const RDA = {
  male: {
    kcal: 2110,
    proteinPerKg: 1.0,
    carbs: 300,
    fat: 45,
    fiber: 30,
    iron: 17,
    calcium: 600,
    vitC: 40,
    vitB12: 1.2,
    vitA: 600,
    zinc: 12,
    folate: 200,
    magnesium: 340,
    vitD: 15,
    potassium: 3500,
    sodium: 2000,
  },
  female: {
    kcal: 1660,
    proteinPerKg: 1.0,
    carbs: 230,
    fat: 40,
    fiber: 30,
    iron: 29,
    calcium: 600,
    vitC: 40,
    vitB12: 1.2,
    vitA: 600,
    zinc: 10,
    folate: 200,
    magnesium: 310,
    vitD: 15,
    potassium: 3500,
    sodium: 2000,
  },
};

/** Which nutrients are "more is better" vs "stay under". */
const NUTRIENT_DIRECTION = {
  kcal: 'neutral',
  protein: 'min',
  carbs: 'neutral',
  fat: 'limit',
  fiber: 'min',
  iron: 'min',
  calcium: 'min',
  vitC: 'min',
  vitB12: 'min',
  vitA: 'min',
  zinc: 'min',
  folate: 'min',
  magnesium: 'min',
  vitD: 'min',
  potassium: 'min',
  sodium: 'limit',
};

const ACTIVITY_LEVELS = [
  { value: 'sedentary', label: 'Sedentary (little exercise)', factor: 1.2 },
  { value: 'lightly_active', label: 'Lightly active (1-3 days/week)', factor: 1.375 },
  { value: 'moderately_active', label: 'Moderately active (3-5 days/week)', factor: 1.55 },
  { value: 'very_active', label: 'Very active (6-7 days/week)', factor: 1.725 },
  { value: 'extra_active', label: 'Athlete / physical job (2x/day)', factor: 1.9 },
];

const GOALS = [
  { value: 'lose', label: 'Lose fat', kcalDelta: -400 },
  { value: 'maintain', label: 'Maintain weight', kcalDelta: 0 },
  { value: 'build', label: 'Build muscle', kcalDelta: 300 },
];

/** Status thresholds, expressed as % of target. */
const STATUS = {
  LOW_MAX: 0.7,
  CLOSE_MAX: 1.0,
  TARGET_MAX: 1.3,
};

/** Protein g/kg adjustments layered on top of the ICMR base. */
const PROTEIN = {
  basePerKg: 1.0,
  byGoal: { lose: 0.6, maintain: 0.2, build: 0.8 },
  trainingBonusPerKg: 0.2,
  trainingDaysThreshold: 4,
  minPerKg: 0.8,
  maxPerKg: 2.2,
};

/** Extra energy/protein on a training day. */
const TRAINING_DAY = {
  kcalPercent: 0.1,
  proteinPercent: 0.15,
};

/** Under this age, automatic calorie targets are withheld. */
const MINOR_AGE = 18;

module.exports = {
  DAYS,
  MEAL_SLOTS,
  NUTRIENT_KEYS,
  NUTRIENT_UNITS,
  NUTRIENT_LABELS,
  NUTRIENT_DIRECTION,
  RDA,
  ACTIVITY_LEVELS,
  GOALS,
  STATUS,
  PROTEIN,
  TRAINING_DAY,
  MINOR_AGE,
};
