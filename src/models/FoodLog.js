'use strict';

const mongoose = require('mongoose');

/**
 * Extras eaten outside the mess: canteen snacks, protein shakes, supplements.
 * nutrientsSnapshot is copied at log time so totals stay stable if the catalog
 * entry is edited later.
 */
const entrySchema = new mongoose.Schema(
  {
    meal: {
      type: String,
      enum: ['breakfast', 'lunch', 'snacks', 'dinner', 'extra'],
      default: 'extra',
    },
    rawText: { type: String, trim: true, maxlength: 120, default: '' },
    foodId: { type: mongoose.Schema.Types.ObjectId, ref: 'Food', default: null },
    quantity: { type: Number, min: 0.01, max: 5000, required: true },
    unit: { type: String, trim: true, maxlength: 30, default: 'serving' },
    nutrientsSnapshot: {
      kcal: Number,
      protein: Number,
      carbs: Number,
      fat: Number,
      fiber: Number,
      iron: Number,
      calcium: Number,
      vitC: Number,
      vitB12: Number,
      vitA: Number,
      zinc: Number,
      folate: Number,
      magnesium: Number,
      vitD: Number,
      potassium: Number,
      sodium: Number,
    },
    notes: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { _id: true }
);

const foodLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    entries: [entrySchema],
  },
  { timestamps: true }
);

foodLogSchema.index({ userId: 1, date: 1 }, { unique: true });

foodLogSchema.set('toJSON', { virtuals: false, versionKey: false });

module.exports = mongoose.model('FoodLog', foodLogSchema);
