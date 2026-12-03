'use strict';

const { verifyToken } = require('../utils/jwt');
const { unauthorized } = require('../utils/errors');
const User = require('../models/User');

/**
 * JWT in a secure HTTP-only cookie. Ownership is derived from the token's
 * `sub` claim only — client-supplied user IDs are ignored everywhere.
 */
function requireAuth(req, res, next) {
  const token = req.cookies?.[req.app.get('cookieName') || 'mm_token'];
  if (!token) return next(unauthorized('Sign in to continue'));

  const payload = verifyToken(token, req.app.get('jwtSecret'));
  if (!payload || !payload.sub) return next(unauthorized('Session expired'));

  req.userId = String(payload.sub);
  req.userEmail = payload.email || null;
  next();
}

/** Attach req.user (document) if a valid token exists; never throws. */
async function optionalAuth(req, res, next) {
  const token = req.cookies?.[req.app.get('cookieName') || 'mm_token'];
  const payload = token ? verifyToken(token, req.app.get('jwtSecret')) : null;
  if (payload?.sub) {
    req.userId = String(payload.sub);
    req.userEmail = payload.email || null;
    req.user = await User.findById(req.userId).lean().catch(() => null);
  }
  next();
}

module.exports = { requireAuth, optionalAuth };
