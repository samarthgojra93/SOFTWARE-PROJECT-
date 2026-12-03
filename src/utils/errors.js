'use strict';

/**
 * Uniform API errors. middleware/errorHandler maps them to responses.
 */

class ApiError extends Error {
  constructor(statusCode, code, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

const badRequest = (message, details) => new ApiError(400, 'BAD_REQUEST', message, details);
const unauthorized = (message = 'Not authenticated') => new ApiError(401, 'UNAUTHORIZED', message);
const forbidden = (message = 'Forbidden') => new ApiError(403, 'FORBIDDEN', message);
const notFound = (message = 'Not found') => new ApiError(404, 'NOT_FOUND', message);
const conflict = (message, details) => new ApiError(409, 'CONFLICT', message, details);
const unprocessable = (message, details) => new ApiError(422, 'UNPROCESSABLE', message, details);
const tooMany = (message = 'Too many requests') => new ApiError(429, 'RATE_LIMITED', message);

module.exports = { ApiError, badRequest, unauthorized, forbidden, notFound, conflict, unprocessable, tooMany };
