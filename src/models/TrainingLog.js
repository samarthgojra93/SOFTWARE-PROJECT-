'use strict';

const mongoose = require('mongoose');

const setSchema = new mongoose.Schema(
  {
    reps: { type: Number, min: 0, max: 1000, default: 0 },
    weightKg: { type: Number, min: 0, max: 1000, default: 0 },
  },
  { _id: false }
);

const exerciseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    muscleGroup: {
      type: String,
      enum: [
        'chest',
        'back',
        'legs',
        'shoulders',
        'arms',
        'core',
        'full_body',
        'cardio',
        'other',
      ],
      default: 'other',
    },
    sets: [setSchema],
    notes: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { _id: false }
);

const cardioSchema = new mongoose.Schema(
  {
    activity: { type: String, trim: true, maxlength: 60, default: 'run' },
    durationMin: { type: Number, min: 0, max: 600, default: 0 },
    distanceKm: { type: Number, min: 0, max: 500, default: 0 },
  },
  { _id: false }
);

const trainingSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    type: { type: String, enum: ['strength', 'cardio'], required: true },
    exercises: [exerciseSchema],
    cardio: { type: cardioSchema, default: null },
    notes: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true }
);

trainingSchema.index({ userId: 1, date: -1 });

trainingSchema.set('toJSON', { virtuals: false, versionKey: false });

module.exports = mongoose.model('TrainingLog', trainingSchema);
