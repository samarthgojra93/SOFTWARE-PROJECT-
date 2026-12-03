'use strict';

const mongoose = require('mongoose');

/**
 * Remembered raw-text -> food mappings, per user.
 * The matcher consults these first so repeated chart items resolve instantly.
 */
const mappingSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rawName: { type: String, required: true, lowercase: true, trim: true, maxlength: 120 },
    foodId: { type: mongoose.Schema.Types.ObjectId, ref: 'Food', required: true },
    foodName: { type: String, trim: true, maxlength: 120, default: '' },
    confidence: { type: Number, min: 0, max: 1, default: 1 },
    uses: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

mappingSchema.index({ userId: 1, rawName: 1 }, { unique: true });

mappingSchema.set('toJSON', { virtuals: false, versionKey: false });

module.exports = mongoose.model('Mapping', mappingSchema);
