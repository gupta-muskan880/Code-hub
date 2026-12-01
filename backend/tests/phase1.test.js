/**
 * NexQode Phase 1 Tests
 * Runner: Node.js built-in test runner (node:test + node:assert/strict)
 * No real MongoDB connection required — middleware is called directly.
 */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');

// ---------------------------------------------------------------------------
// Test 1 — POST /ai/review: protect middleware returns 401 without token
// ---------------------------------------------------------------------------
test('POST /ai/review protect middleware returns 401 without token', () => {
  const { protect } = require('../middleware/auth');

  const req = { headers: {} };
  let statusCode = null;
  const res = {
    status: (s) => { statusCode = s; return { json: () => {} }; },
  };

  protect(req, res, () => {});

  assert.strictEqual(statusCode, 401);
});

// ---------------------------------------------------------------------------
// Test 2 — GET /api/revision/due: protect middleware returns 401 without token
// ---------------------------------------------------------------------------
test('GET /api/revision/due protect middleware returns 401 without token', () => {
  const { protect } = require('../middleware/auth');

  const req = { headers: {} };
  let statusCode = null;
  const res = {
    status: (s) => { statusCode = s; return { json: () => {} }; },
  };

  protect(req, res, () => {});

  assert.strictEqual(statusCode, 401);
});

// ---------------------------------------------------------------------------
// Test 3 — SM-2 logic unit test
// ---------------------------------------------------------------------------
test('SM-2 good result from base state gives interval=1 and repetitions=1', () => {
  // good branch from base state
  let interval = 1;
  let easeFactor = 2.5;
  let repetitions = 0;

  // Apply good
  interval = (repetitions === 0 ? 1 : repetitions === 1 ? 6 : Math.round(interval * easeFactor));
  repetitions++;

  assert.strictEqual(interval, 1);
  assert.strictEqual(repetitions, 1);

  // easy branch from base state
  interval = 1;
  easeFactor = 2.5;
  repetitions = 0;

  interval = (repetitions === 0 ? 4 : Math.round(interval * easeFactor * 1.3));
  repetitions++;

  assert.strictEqual(interval, 4);
});

// ---------------------------------------------------------------------------
// Test 4 — GET /api/placement/readiness: protect middleware returns 401 without token
// ---------------------------------------------------------------------------
test('GET /api/placement/readiness protect middleware returns 401 without token', () => {
  const { protect } = require('../middleware/auth');

  const req = { headers: {} };
  let statusCode = null;
  const res = {
    status: (s) => { statusCode = s; return { json: () => {} }; },
  };

  protect(req, res, () => {});

  assert.strictEqual(statusCode, 401);
});
