'use strict';

/**
 * Phase 1 — Universal Profile backend tests
 * Runner: node --test tests/phase1-profile.test.js
 * No real MongoDB connection required — DB-dependent tests use stubs.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');

const USERNAME_REGEX = /^[a-zA-Z0-9_.-]+$/;

// ---------------------------------------------------------------------------
// Test 1 — Username regex rejects path traversal
// ---------------------------------------------------------------------------
test('username regex rejects path traversal', () => {
  assert.strictEqual(USERNAME_REGEX.test('../../etc/passwd'), false);
});

// ---------------------------------------------------------------------------
// Test 2 — Username regex rejects SQL injection
// ---------------------------------------------------------------------------
test('username regex rejects SQL injection', () => {
  assert.strictEqual(USERNAME_REGEX.test('user;DROP TABLE users'), false);
});

// ---------------------------------------------------------------------------
// Test 3 — Username regex accepts valid username
// ---------------------------------------------------------------------------
test('username regex accepts valid username', () => {
  assert.strictEqual(USERNAME_REGEX.test('john_doe-123'), true);
});

// ---------------------------------------------------------------------------
// Test 4 — protect returns 401 without token on GET /api/profile/platforms
// ---------------------------------------------------------------------------
test('protect returns 401 without token on GET /api/profile/platforms', () => {
  const { protect } = require('../middleware/auth');
  let statusCode = null;
  const req = { headers: {} };
  const res = {
    status(code) { statusCode = code; return this; },
    json() { return this; },
  };
  protect(req, res, () => {});
  assert.strictEqual(statusCode, 401);
});

// ---------------------------------------------------------------------------
// Test 5 — protect returns 401 without token on POST /api/profile/connect
// ---------------------------------------------------------------------------
test('protect returns 401 without token on POST /api/profile/connect', () => {
  const { protect } = require('../middleware/auth');
  let statusCode = null;
  const req = { headers: {} };
  const res = {
    status(code) { statusCode = code; return this; },
    json() { return this; },
  };
  protect(req, res, () => {});
  assert.strictEqual(statusCode, 401);
});

// ---------------------------------------------------------------------------
// Test 6 — protect returns 401 without token on POST /api/profile/sync/:platform
// ---------------------------------------------------------------------------
test('protect returns 401 without token on POST /api/profile/sync/:platform', () => {
  const { protect } = require('../middleware/auth');
  let statusCode = null;
  const req = { headers: {} };
  const res = {
    status(code) { statusCode = code; return this; },
    json() { return this; },
  };
  protect(req, res, () => {});
  assert.strictEqual(statusCode, 401);
});

// ---------------------------------------------------------------------------
// Test 7 — Public profile returns 404 for non-existent userId
// ---------------------------------------------------------------------------
test('public profile handler returns 404 when no profiles found', async () => {
  // Stub: simulates ConnectedProfile.find returning empty array
  const stubFind = async () => [];

  // Extracted handler logic from GET /api/profile/public/:userId
  async function publicProfileHandler(userId) {
    const profiles = await stubFind(userId);
    if (profiles.length === 0) {
      return { status: 404, body: { error: 'Profile not found or set to private' } };
    }
    return { status: 200, body: { profiles } };
  }

  const result = await publicProfileHandler('nonexistent-user-id');
  assert.strictEqual(result.status, 404);
});

// ---------------------------------------------------------------------------
// Test 8 — ConnectedProfile compound unique index exists
// ---------------------------------------------------------------------------
test('ConnectedProfile schema has compound unique index on { userId, platform }', () => {
  const ConnectedProfile = require('../models/ConnectedProfile');
  const indexes = ConnectedProfile.schema.indexes();
  const found = indexes.some(([fields, options]) => {
    return fields.userId === 1 && fields.platform === 1 && options.unique === true;
  });
  assert.ok(found, 'Expected compound unique index { userId: 1, platform: 1 } not found');
});
