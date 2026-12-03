'use strict';

const { z } = require('zod');

/**
 * Canonical shape of a meal chart, produced by the text parser and the Gemini
 * extractor alike. Nothing may touch the database until it passes this schema
 * — OCR/LLM output is untrusted input.
 */

const chartItemSchema = z.object({
  rawText: z.string().trim().min(1).max(120),
  quantity: z.number().min(0.01).max(5000).optional(),
  unit: z.string().trim().max(30).optional(),
});

const mealSchema = z.object({
  breakfast: z.array(chartItemSchema).max(20).default([]),
  lunch: z.array(chartItemSchema).max(20).default([]),
  snacks: z.array(chartItemSchema).max(20).default([]),
  dinner: z.array(chartItemSchema).max(20).default([]),
});

const daySchema = z.object({
  day: z.enum(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']),
  meals: mealSchema,
});

/** Raw model output from Gemini / hand-built arrays. */
const extractedChartSchema = z.object({
  days: z.array(daySchema).min(1).max(7),
  notes: z.string().max(500).optional(),
});

/** Normalized chart item after matching against the food database. */
const resolvedItemSchema = z.object({
  rawText: z.string().min(1).max(120),
  foodId: z.string().nullable().default(null),
  quantity: z.number().min(0.01).max(5000).default(1),
  unit: z.string().max(30).default('serving'),
  needsMapping: z.boolean().default(false),
  matchedFoodName: z.string().max(120).nullable().default(null),
  confidence: z.number().min(0).max(1).nullable().default(null),
});

module.exports = {
  chartItemSchema,
  mealSchema,
  daySchema,
  extractedChartSchema,
  resolvedItemSchema,
};
