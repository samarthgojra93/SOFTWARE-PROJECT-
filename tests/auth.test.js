'use strict';

const express = require('express');
const cookieParser = require('cookie-parser');
const request = require('supertest');
const { buildApp } = require('../src/server');
const { requireAuth } = require('../src/middleware/auth');
const { signToken } = require('../src/utils/jwt');
const { authLimiter } = require('../src/middleware/limiters');

describe('authentication', () => {
  it('rejects protected routes without a token', async () => {
    const app = express();
    app.set('cookieName', 'mm_token');
    app.set('jwtSecret', 'test-secret');
    app.use(cookieParser());
    app.get('/protected', requireAuth, (_req, res) => res.json({ ok: true }));
    app.use((err, _req, res, _next) => res.status(err.statusCode).json({ error: err.message }));

    const response = await request(app).get('/protected');
    expect(response.status).toBe(401);
  });

  it('accepts a valid token cookie and exposes the user id', async () => {
    const app = express();
    app.set('cookieName', 'mm_token');
    app.set('jwtSecret', 'test-secret');
    app.use(cookieParser());
    app.get('/protected', requireAuth, (req, res) =>
      res.json({ userId: req.userId, userEmail: req.userEmail })
    );
    app.use((err, _req, res, _next) => res.status(err.statusCode).json({ error: err.message }));

    const token = signToken({ sub: '507f1f77bcf86cd799439011', email: 'test@example.com' }, 'test-secret', '1h');
    const response = await request(app)
      .get('/protected')
      .set('Cookie', `mm_token=${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      userId: '507f1f77bcf86cd799439011',
      userEmail: 'test@example.com',
    });
  });

  it('builds the app and health route without secure cookies in development', async () => {
    const app = buildApp({
      MONGODB_URI: 'mongodb://127.0.0.1:27017/test',
      NODE_ENV: 'development',
      COOKIE_SECURE: 'auto',
    });

    expect(app.get('cookieSecure')).toBe(false);
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
  });

  it('exports authLimiter as middleware', () => {
    expect(typeof authLimiter).toBe('function');
  });
});
