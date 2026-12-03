'use strict';

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { errorHandler } = require('./middleware/errorHandler');
const { loadEnv } = require('./config/env');

function buildApp(env = process.env) {
  const cfg = loadEnv(env);

  const app = express();
  app.set('envCfg', cfg);
  app.set('cookieName', cfg.COOKIE_NAME);
  app.set('jwtSecret', cfg.JWT_SECRET);
  app.set(
    'cookieSecure',
    cfg.COOKIE_SECURE === 'true' ||
      (cfg.COOKIE_SECURE === 'auto' && cfg.NODE_ENV === 'production')
  );

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  const origin = cfg.CLIENT_ORIGIN;
  app.use(
    cors({
      origin: origin ? [origin] : true,
      credentials: true,
    })
  );

  // Routes
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/profile', require('./routes/profile'));
  app.use('/api/charts', require('./routes/charts'));
  app.use('/api/foods', require('./routes/foods'));
  app.use('/api/analysis', require('./routes/analysis'));
  app.use('/api/extras', require('./routes/extras'));
  app.use('/api/training', require('./routes/training'));

  app.get('/api/health', (req, res) => res.json({ ok: true, env: cfg.NODE_ENV }));

  app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use(errorHandler);
  return app;
}

module.exports = { buildApp };
