'use strict';

/**
 * Phase 1 Tests — FEAT-002: Spaced Repetition SM-2 Algorithm
 * Runner: Node.js built-in test runner
 * No real MongoDB connection required — all logic is extracted from the route handler.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');

// ---------------------------------------------------------------------------
// Extracted SM-2 logic (mirrors routes/revision.js)
// ---------------------------------------------------------------------------
function applySM2(doc, result) {
  let { interval, easeFactor: ef, repetitions } = doc;

  if (result === 'again') {
    interval = 1;
    ef = Math.max(1.3, ef - 0.2);
    repetitions = 0;
  } else if (result === 'hard') {
    interval = Math.max(1, Math.round(interval * 1.2));
    ef = Math.max(1.3, ef - 0.15);
    repetitions++;
  } else if (result === 'good') {
    interval = repetitions === 0 ? 1 : repetitions === 1 ? 6 : Math.round(interval * ef);
    repetitions++;
  } else if (result === 'easy') {
    interval = repetitions === 0 ? 4 : Math.round(interval * ef * 1.3);
    ef = Math.min(2.65, ef + 0.15);
    repetitions++;
  }

  return { interval, easeFactor: ef, repetitions };
}

const BASE_DOC = { interval: 1, easeFactor: 2.5, repetitions: 0 };

// ---------------------------------------------------------------------------
// Test 1 — SM-2 'good' from base state: interval=1, repetitions=1
// ---------------------------------------------------------------------------
test("SM-2 'good' result from base state produces interval=1 and repetitions=1", () => {
  const result = applySM2(BASE_DOC, 'good');
  assert.strictEqual(result.interval, 1, "interval must be 1 for first 'good' (repetitions=0)");
  assert.strictEqual(result.repetitions, 1, "repetitions must increment to 1");
});

// ---------------------------------------------------------------------------
// Test 2 — SM-2 'easy' from base state: interval=4
// ---------------------------------------------------------------------------
test("SM-2 'easy' result from base state produces interval=4", () => {
  const result = applySM2(BASE_DOC, 'easy');
  assert.strictEqual(result.interval, 4, "first 'easy' (repetitions=0) must produce interval=4");
});

// ---------------------------------------------------------------------------
// Test 3 — SM-2 'again' resets repetitions to 0 and interval to 1
// ---------------------------------------------------------------------------
test("SM-2 'again' result resets repetitions to 0 and interval to 1", () => {
  // Start from a non-zero state to prove it resets
  const docAfterProgress = { interval: 6, easeFactor: 2.5, repetitions: 2 };
  const result = applySM2(docAfterProgress, 'again');
  assert.strictEqual(result.repetitions, 0, "repetitions must reset to 0 on 'again'");
  assert.strictEqual(result.interval, 1, "interval must reset to 1 on 'again'");
});

// ---------------------------------------------------------------------------
// Test 4 — RevisionSchedule model has required fields
// ---------------------------------------------------------------------------
test('RevisionSchedule model schema contains required fields', () => {
  const RevisionSchedule = require('../models/RevisionSchedule');
  const paths = Object.keys(RevisionSchedule.schema.paths);

  const required = ['userId', 'problemId', 'nextReviewDate', 'interval', 'easeFactor', 'repetitions', 'lastResult'];
  for (const field of required) {
    assert.ok(paths.includes(field), `Schema must contain field: ${field}`);
  }
});
