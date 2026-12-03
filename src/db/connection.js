'use strict';

const mongoose = require('mongoose');

let cached = null;

async function connect(uri) {
  if (cached) return cached;
  cached = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
  return cached;
}

async function disconnect() {
  if (cached) {
    await mongoose.disconnect();
    cached = null;
  }
}

module.exports = { connect, disconnect };
