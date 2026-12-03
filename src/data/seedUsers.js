'use strict';

/**
 * Seed user profiles for tests.
 *
 * Passwords are intentionally plaintext — tests hash them before writing to
 * the database, so this module never deals with bcrypt output.
 *
 * Profiles cover the three branches the targets code cares about:
 *   - adult male bulking (20, build, 5 training days)
 *   - adult female losing fat (19, lose, 3 training days)
 *   - minor (16) — under MINOR_AGE, automatic calorie targets are withheld
 */

function buildSeedUsers() {
  return [
    {
      email: 'arjun@example.com',
      password: 'Password123!',
      profile: {
        sex: 'male',
        age: 20,
        heightCm: 175,
        weightKg: 68,
        activityLevel: 'moderately_active',
        goal: 'build',
        trainingDaysPerWeek: 5,
      },
    },
    {
      email: 'priya@example.com',
      password: 'Password123!',
      profile: {
        sex: 'female',
        age: 19,
        heightCm: 162,
        weightKg: 61,
        activityLevel: 'lightly_active',
        goal: 'lose',
        trainingDaysPerWeek: 3,
      },
    },
    {
      email: 'minor@example.com',
      password: 'Password123!',
      profile: {
        sex: 'male',
        age: 16,
        heightCm: 168,
        weightKg: 54,
        activityLevel: 'lightly_active',
        goal: 'maintain',
        trainingDaysPerWeek: 2,
      },
    },
  ];
}

module.exports = { buildSeedUsers };
