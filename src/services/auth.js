'use strict';

const User = require('../models/User');
const { hashPassword, comparePassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');
const { ApiError, badRequest, unauthorized } = require('../utils/errors');
const { MINOR_AGE } = require('../utils/constants');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateEmail(email) {
  return typeof email === 'string' && EMAIL_RE.test(email.trim()) && email.length <= 254;
}

function validatePassword(password) {
  return (
    typeof password === 'string' &&
    password.length >= 8 &&
    password.length <= 72 &&
    /[A-Za-z]/.test(password) &&
    /\d/.test(password)
  );
}

async function register({ email, password, name }) {
  if (!validateEmail(email)) throw badRequest('Enter a valid email address');
  if (!validatePassword(password))
    throw badRequest('Password must be 8-72 characters and include a letter and a number');
  if (name !== undefined && typeof name !== 'string') throw badRequest('Name must be a string');

  const existing = await User.findOne({ email: email.trim().toLowerCase() }).lean();
  if (existing) throw new ApiError(409, 'CONFLICT', 'An account with this email already exists');

  const passwordHash = await hashPassword(password);
  const user = await User.create({
    email: email.trim().toLowerCase(),
    passwordHash,
    name: (name || '').toString().trim().slice(0, 60),
  });
  return user;
}

async function login({ email, password }) {
  if (!validateEmail(email) || typeof password !== 'string') {
    throw unauthorized('Invalid email or password');
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user || !(await comparePassword(password, user.passwordHash))) {
    throw unauthorized('Invalid email or password');
  }
  return user;
}

function issueToken(user, secret, expiresIn) {
  return signToken({ sub: String(user._id), email: user.email }, secret, expiresIn);
}

/**
 * Decide whether an automatic calorie target may be shown.
 * Under MINOR_AGE we withhold it; macros/protein suggestions may still show.
 */
function minorFlags(profile = {}) {
  const isMinor = Number.isFinite(profile.age) && profile.age > 0 && profile.age < MINOR_AGE;
  return { isMinor };
}

module.exports = { register, login, issueToken, validateEmail, validatePassword, minorFlags };
