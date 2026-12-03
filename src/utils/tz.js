'use strict';

/**
 * Browser-time-zone-aware date helpers.
 *
 * The client always sends local dates as YYYY-MM-DD. We treat those as
 * "a day in the user's time zone", never as an instant, so a 23:50 entry
 * lands on the day the user means — not the day UTC shifts it to.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(str) {
  if (typeof str !== 'string' || !DATE_RE.test(str)) return false;
  const d = new Date(`${str}T00:00:00`);
  return !Number.isNaN(d.getTime());
}

/** YYYY-MM-DD -> Date at local midnight. */
function toLocalDate(str) {
  return new Date(`${str}T00:00:00`);
}

/** Date -> YYYY-MM-DD in local time. */
function fromLocalDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Today's key in the server's local zone (browser zone is what matters; see README). */
function todayKey() {
  return fromLocalDate(new Date());
}

function addDays(key, n) {
  const d = toLocalDate(key);
  d.setDate(d.getDate() + n);
  return fromLocalDate(d);
}

function diffDays(a, b) {
  return Math.round((toLocalDate(b) - toLocalDate(a)) / DAY_MS);
}

/** All dates from `from` to `to` inclusive, as YYYY-MM-DD strings. */
function dateRange(from, to) {
  const out = [];
  let cur = from;
  let guard = 0;
  while (cur <= to && guard < 400) {
    out.push(cur);
    cur = addDays(cur, 1);
    guard += 1;
  }
  return out;
}

module.exports = {
  DAY_MS,
  isValidDate,
  toLocalDate,
  fromLocalDate,
  todayKey,
  addDays,
  diffDays,
  dateRange,
};
