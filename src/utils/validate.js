'use strict';

/**
 * zod helpers shared by routes and services.
 * Loose coercion (strings -> numbers) is applied here so controllers can
 * trust the types that come out of request bodies and query strings.
 */

const { z } = require('zod');

function parseBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return res.status(400).json({ error: 'Validation failed', details });
    }
    req.body = result.data;
    return next();
  };
}

function parseQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return res.status(400).json({ error: 'Invalid query parameters', details });
    }
    req.query = result.data;
    return next();
  };
}

module.exports = { z, parseBody, parseQuery };
