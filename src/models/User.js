'use strict';

const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema(
  {
    sex: { type: String, enum: ['male', 'female'], default: null },
    age: { type: Number, min: 10, max: 100, default: null },
    heightCm: { type: Number, min: 100, max: 250, default: null },
    weightKg: { type: Number, min: 20, max: 400, default: null },
    activityLevel: {
      type: String,
      enum: ['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extra_active'],
      default: 'sedentary',
    },
    goal: { type: String, enum: ['lose', 'maintain', 'build'], default: 'maintain' },
    trainingDaysPerWeek: { type: Number, min: 0, max: 7, default: 0 },
  },
  { _id: false }
);

const targetsSchema = new mongoose.Schema(
  {
    kcal: { type: Number, min: 0 },
    protein: { type: Number, min: 0 },
    carbs: { type: Number, min: 0 },
    fat: { type: Number, min: 0 },
    fiber: { type: Number, min: 0 },
    iron: { type: Number, min: 0 },
    calcium: { type: Number, min: 0 },
    vitC: { type: Number, min: 0 },
    vitB12: { type: Number, min: 0 },
    vitA: { type: Number, min: 0 },
    zinc: { type: Number, min: 0 },
    folate: { type: Number, min: 0 },
    magnesium: { type: Number, min: 0 },
    vitD: { type: Number, min: 0 },
    potassium: { type: Number, min: 0 },
    sodium: { type: Number, min: 0 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, trim: true, maxlength: 60, default: '' },
    profile: { type: profileSchema, default: () => ({}) },
    /** Suggested targets the user has not confirmed yet. */
    suggestedTargets: { type: targetsSchema, default: null },
    /** Confirmed targets; null until the user explicitly confirms. */
    targets: { type: targetsSchema, default: null },
    targetsConfirmedAt: Date,
    isMinor: { type: Boolean, default: false },
    prefs: {
      timezone: { type: String, default: '' },
      consentAiExplanation: { type: Boolean, default: false },
      units: { type: String, enum: ['metric'], default: 'metric' },
    },
  },
  { timestamps: true }
);

userSchema.index({ email: 1 }, { unique: true });

userSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
