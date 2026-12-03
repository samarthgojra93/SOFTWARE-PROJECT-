'use strict';

module.exports = {
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.js'],
    testTimeout: 30000,
    hookTimeout: 60000,
  },
};
