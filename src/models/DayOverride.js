'use strict';

const mongoose = require('mongoose');

/**
 * Per-day adjustments to a repeating weekly template.
 * Skipped meals and replaced items are stored explicitly so the template
 * stays untouched and the analysis can subtract/replace deterministically.
 */
const overrideSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    chartId: { type: mongoose.Schema.Types.ObjectId, ref: 'MealChart', default: null },
    /** Meal slots skipped that day, e.g. ['snacks']. */
    skippedMeals: [{ type: String, enum: ['breakfast', 'lunch', 'snacks', 'dinner'] }],
    /** Items removed by their index within the slot. */
    removedItems: [
      {
        day: String,
        meal: String,
        index: Number,
        rawText: String,
      },
    ],
    /** Items eaten outside the mess that day (extra curry, canteen snack, shake). */
    addedItems: [
      {
        meal: { type: String, enum: ['breakfast', 'lunch', 'snacks', 'dinner', 'extra'], default: 'extra' },
        rawText: String,
        foodId: { type: mongoose.Schema.Types.ObjectId, ref: 'Food', default: null },
        quantity: { type: Number, default: 1 },
        unit: { type: String, default: 'serving' },
        needsMapping: { type: Boolean, default: true },
        matchedFoodName: { type: String, default: null },
      },
    ],
  },
  { timestamps: true }
);

overrideSchema.index({ userId: 1, date: 1 }, { unique: true });

overrideSchema.set('toJSON', { virtuals: false, versionKey: false });

module.exports = mongoose.model('DayOverride', overrideSchema);
