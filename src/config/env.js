'use strict';

/**
 * Single place where environment is read and validated.
 * Fails fast on a missing required value in production; tolerates missing
 * optional keys so the app runs without Gemini/USDA credentials.
 */

const required = ['MONGODB_URI'];
const optional = {
  PORT: 4000,
  NODE_ENV: 'development',
  JWT_SECRET: 'dev-only-change-me',
  JWT_EXPIRES_IN: '7d',
  COOKIE_NAME: 'mm_token',
  COOKIE_SECURE: 'auto',
  CLIENT_ORIGIN: 'http://localhost:5173',
  GEMINI_API_KEY: '',
  GEMINI_MODEL: 'gemini-2.5-flash',
  USDA_API_KEY: '',
  MAX_FILE_MB: 10,
  RATE_LIMIT_WINDOW_MS: 15 * 60 * 1000,
  RATE_LIMIT_MAX: 100,
  UPLOAD_RATE_LIMIT_MAX: 20,
};

function loadEnv(env = process.env) {
  const missing = required.filter((k) => !env[k]);
  if (missing.length) {
    throw new Error(`Missing required env vars: ${missing.join(', ')}`);
  }

  const cfg = {};
  for (const [key, fallback] of Object.entries(optional)) {
    const raw = env[key];
    if (raw === undefined || raw === '') {
      cfg[key] = fallback;
      continue;
    }
    if (typeof fallback === 'number') {
      const n = Number(raw);
      cfg[key] = Number.isFinite(n) ? n : fallback;
    } else if (typeof fallback === 'boolean') {
      cfg[key] = raw === 'true';
    } else {
      cfg[key] = raw;
    }
  }
  return cfg;
}

module.exports = { loadEnv, required, optional };
