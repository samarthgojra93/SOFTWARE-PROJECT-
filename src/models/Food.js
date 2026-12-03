'use strict';

const mongoose = require('mongoose');

const nutrientSchema = new mongoose.Schema(
  {
    kcal: { type: Number, default: 0 },
    protein: { type: Number, default: 0 },
    carbs: { type: Number, default: 0 },
    fat: { type: Number, default: 0 },
    fiber: { type: Number, default: 0 },
    iron: { type: Number, default: 0 },
    calcium: { type: Number, default: 0 },
    vitC: { type: Number, default: 0 },
    vitB12: { type: Number, default: 0 },
    vitA: { type: Number, default: 0 },
    zinc: { type: Number, default: 0 },
    folate: { type: Number, default: 0 },
    magnesium: { type: Number, default: 0 },
    vitD: { type: Number, default: 0 },
    potassium: { type: Number, default: 0 },
    sodium: { type: Number, default: 0 },
  },
  { _id: false }
);

const foodSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    aliases: [{ type: String, lowercase: true, trim: true, maxlength: 60 }],
    category: {
      type: String,
      enum: [
        'grains',
        'pulses',
        'vegetables',
        'non_veg',
        'dairy',
        'fruits',
        'snacks',
        'sweets',
        'beverages',
        'nuts_seeds',
        'condiments',
        'other',
      ],
      default: 'other',
    },
    servingLabel: { type: String, trim: true, maxlength: 80, default: '1 serving' },
    nutrients: { type: nutrientSchema, required: true },
    source: { type: String, default: 'IFCT2017-estimate' },
    isCustom: { type: Boolean, default: false },
    /** Set when the food was added by a specific user; null for catalog items. */
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  },
  { timestamps: true }
);

foodSchema.index({ name: 'text', aliases: 'text' });
foodSchema.index({ userId: 1 });

foodSchema.set('toJSON', { virtuals: false, versionKey: false });

module.exports = mongoose.model('Food', foodSchema);
