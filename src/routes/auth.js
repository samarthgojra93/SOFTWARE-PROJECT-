'use strict';

const express = require('express');
const { register, login, issueToken } = require('../services/auth');
const { requireAuth } = require('../middleware/auth');
const { authLimiter } = require('../middleware/limiters');
const { parseBody } = require('../utils/validate');
const { z } = require('zod');

const router = express.Router();

const registerSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(72),
  name: z.string().max(60).optional(),
});

const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(72),
});

function setTokenCookie(res, token) {
  const secure = res.req.app.get('cookieSecure');
  res.cookie(res.req.app.get('cookieName'), token, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function clearTokenCookie(res) {
  res.clearCookie(res.req.app.get('cookieName'), { httpOnly: true, sameSite: 'lax', secure: res.req.app.get('cookieSecure'), path: '/' });
}

router.post('/register', authLimiter, parseBody(registerSchema), async (req, res, next) => {
  try {
    const user = await register(req.body);
    const cfg = req.app.get('envCfg');
    const token = issueToken(user, cfg.JWT_SECRET, cfg.JWT_EXPIRES_IN);
    setTokenCookie(res, token);
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, parseBody(loginSchema), async (req, res, next) => {
  try {
    const user = await login(req.body);
    const cfg = req.app.get('envCfg');
    const token = issueToken(user, cfg.JWT_SECRET, cfg.JWT_EXPIRES_IN);
    setTokenCookie(res, token);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res) => {
  clearTokenCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const User = require('../models/User');
    const user = await User.findById(req.userId).lean();
    if (!user) return res.status(401).json({ error: 'User not found' });
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
