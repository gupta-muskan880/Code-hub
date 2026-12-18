/**
 * Pure date-bucketing utilities for the coding activity heatmap.
 * Shared by the profile analytics route and unit tests.
 */

function toISODate(date) {
  const d = new Date(date);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * buildDailyCounts — buckets ISO date strings into UTC day buckets.
 * Only the trailing `windowDays` days ending today (UTC) are emitted, including
 * zero-count days, so the UI grid never has gaps.
 */
function buildDailyCounts(dateInputs, windowDays = 365) {
  const counts = new Map();
  for (const input of dateInputs || []) {
    const t = Date.parse(input);
    if (Number.isNaN(t)) continue;
    const key = toISODate(t);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const days = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let i = windowDays - 1; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const key = toISODate(d);
    days.push({ date: key, count: counts.get(key) || 0 });
  }
  return days;
}

module.exports = { buildDailyCounts, toISODate };
