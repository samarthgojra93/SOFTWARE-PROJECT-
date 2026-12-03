'use strict';

const mongoose = require('mongoose');

const chartItemSchema = new mongoose.Schema(
  {
    rawText: { type: String, required: true, trim: true, maxlength: 120 },
    quantity: { type: Number, min: 0.01, max: 5000, default: 1 },
    unit: { type: String, trim: true, maxlength: 30, default: 'serving' },
    foodId: { type: mongoose.Schema.Types.ObjectId, ref: 'Food', default: null },
    needsMapping: { type: Boolean, default: true },
    matchedFoodName: { type: String, trim: true, maxlength: 120, default: null },
    confidence: { type: Number, min: 0, max: 1, default: null },
  },
  { _id: true }
);

const mealSchema = new mongoose.Schema(
  {
    breakfast: [chartItemSchema],
    lunch: [chartItemSchema],
    snacks: [chartItemSchema],
    dinner: [chartItemSchema],
  },
  { _id: false }
);

const daySchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
      required: true,
    },
    meals: { type: mealSchema, required: true },
  },
  { _id: false }
);

const chartSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, trim: true, maxlength: 80, default: 'Weekly mess chart' },
    source: { type: String, enum: ['image', 'pdf', 'csv', 'text'], required: true },
    status: { type: String, enum: ['draft', 'reviewed', 'active'], default: 'draft' },
    days: { type: [daySchema], required: true, validate: (v) => v.length > 0 },
    notes: { type: String, maxlength: 500, default: '' },
    /** Items the matcher could not resolve; cleared as the user resolves them. */
    unmappedItems: [
      {
        day: String,
        meal: String,
        rawText: String,
        index: Number,
      },
    ],
  },
  { timestamps: true }
);

chartSchema.index({ userId: 1, createdAt: -1 });

chartSchema.set('toJSON', { virtuals: false, versionKey: false });

module.exports = mongoose.model('MealChart', chartSchema);
