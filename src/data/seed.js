'use strict';

/**
 * Seed the food catalog. Idempotent: skips if any foods exist for the user-less
 * catalog scope.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Food = require('../models/Food');

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI is required');
    process.exit(1);
  }
  await mongoose.connect(uri);

  let foods;
  try {
    ({ FOODS } = require('./indianFoods'));
  } catch {
    console.error('indianFoods.js not found — run the food dataset builder first');
    process.exit(1);
  }

  const existing = await Food.countDocuments({});
  if (existing > 0) {
    console.log(`Catalog already has ${existing} foods; skipping seed.`);
    await mongoose.disconnect();
    return;
  }

  const docs = foods.map((f) => ({ ...f, userId: null, isCustom: false }));
  await Food.insertMany(docs);
  console.log(`Seeded ${docs.length} foods.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
