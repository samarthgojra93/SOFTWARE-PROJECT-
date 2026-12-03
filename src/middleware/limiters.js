'use strict';

const rateLimit = require('express-rate-limit');

/** Auth routes: tight, keyed by IP. */
const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Try again in a few minutes.' },
});

/** Uploads: heavier payload, still bounded. */
function uploadLimiter(max) {
  return rateLimit({
    windowMs: 60 * 60 * 1000,
    max: max || 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many uploads. Try again later.' },
  });
}

module.exports = { authLimiter, uploadLimiter };
