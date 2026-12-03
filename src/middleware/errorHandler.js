'use strict';

const { ApiError } = require('../utils/errors');

/**
 * Central error mapping. Never leak stack traces to clients.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.statusCode || err.status || 500;
  const code = err.code && typeof err.code === 'string' ? err.code : 'INTERNAL';
  const message = status >= 500 ? 'Something went wrong' : err.message;

  if (status >= 500) {
    console.error('[error]', err);
  }

  res.status(status).json({
    error: message,
    code,
    details: err.details || undefined,
  });
}

module.exports = { errorHandler };
