/**
 * Refresh-session lifecycle against a MongoDB server.
 * Runs only when MONGO_TEST_URI is set (use a throwaway database: it is dropped).
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const uri = process.env.MONGO_TEST_URI;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'session_test_secret_at_least_32_characters_long';
if (uri) process.env.MONGO_URI = uri;

test('MongoDB refresh sessions', { skip: !uri && 'MONGO_TEST_URI not set' }, async (t) => {
  const mongoose = require('mongoose');
  const request = require('supertest');
  const jwt = require('jsonwebtoken');
  // Signup/login limits are not under test here and would trip after 10 accounts.
  require('../middleware/rateLimiter').authLimiter = (req, res, next) => next();
  const { app } = require('../index');
  const { initDB, isDBConnected } = require('../db');
  const User = require('../models/User');
  const { RefreshSession } = require('../models/PlatformModels');

  await initDB();
  assert.ok(isDBConnected(), 'test database must be reachable');
  await User.deleteMany({});
  await RefreshSession.deleteMany({});
  t.after(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

  let n = 0;
  async function signup() {
    n += 1;
    const email = `session${n}_${Date.now()}@nq.test`;
    const res = await request(app).post('/signup').send({ username: `session${n}`, email, password: 'Password123' });
    assert.equal(res.status, 201);
    return { email, token: res.body.token, cookie: cookieOf(res), id: String(res.body.user.id) };
  }
  const cookieOf = (res) => res.headers['set-cookie'][0].split(';')[0];
  const refresh = (cookie) => request(app).post('/auth/refresh').set('Cookie', cookie);
  const bearer = (token) => ({ Authorization: `Bearer ${token}` });

  await t.test('only a hash is stored, and it exists as soon as signup returns', async () => {
    const u = await signup();
    const rows = await RefreshSession.find({ userId: u.id }).lean();
    assert.equal(rows.length, 1);
    assert.ok(!JSON.stringify(rows).includes(u.cookie.split('=')[1]));
  });

  await t.test('access tokens are short-lived', async () => {
    const u = await signup();
    const { iat, exp } = jwt.decode(u.token);
    assert.ok(exp - iat <= 15 * 60, `lifetime was ${exp - iat}s`);
  });

  await t.test('logout revokes the stored session', async () => {
    const u = await signup();
    await request(app).post('/logout').set('Cookie', u.cookie).set(bearer(u.token));
    assert.equal((await refresh(u.cookie)).status, 401);
    assert.equal((await request(app).get('/me').set(bearer(u.token))).status, 401);
  });

  await t.test('rotation then replay revokes the whole family', async () => {
    const u = await signup();
    const rotated = await refresh(u.cookie);
    assert.equal(rotated.status, 200);
    assert.equal((await refresh(u.cookie)).status, 401);
    assert.equal((await refresh(cookieOf(rotated))).status, 401);
    assert.equal((await request(app).get('/me').set(bearer(rotated.body.token))).status, 401);
  });

  // FerretDB (a local stand-in) does not make findOneAndUpdate atomic.
  const { ferretdbVersion } = await mongoose.connection.db.admin().command({ buildInfo: 1 });
  await t.test('concurrent refreshes never leave a usable fork', { skip: Boolean(ferretdbVersion) && 'needs real MongoDB' }, async () => {
    const u = await signup();
    const results = await Promise.all([refresh(u.cookie), refresh(u.cookie), refresh(u.cookie)]);
    const ok = results.filter((r) => r.status === 200);
    assert.ok(ok.length <= 1, `${ok.length} rotations succeeded`);
    assert.equal(await RefreshSession.countDocuments({ userId: u.id, revokedAt: null }), 0);
  });

  await t.test('password reset revokes sessions', async () => {
    const u = await signup();
    const forgot = await request(app).post('/auth/forgot-password').send({ email: u.email });
    const reset = await request(app).post('/auth/reset-password').send({ token: forgot.body.devToken, newPassword: 'Changed12345' });
    assert.equal(reset.status, 200);
    assert.equal((await refresh(u.cookie)).status, 401);
  });

  await t.test('password change revokes sessions', async () => {
    const u = await signup();
    const res = await request(app).post('/auth/change-password').set(bearer(u.token))
      .send({ currentPassword: 'Password123', newPassword: 'Changed12345' });
    assert.equal(res.status, 200);
    assert.equal((await refresh(u.cookie)).status, 401);
  });

  await t.test('revoking a listed session and logout-all take effect', async () => {
    const u = await signup();
    const second = await request(app).post('/login').send({ email: u.email, password: 'Password123' });
    const list = await request(app).get('/auth/sessions').set(bearer(u.token));
    assert.equal(list.body.sessions.length, 2);
    for (const s of list.body.sessions.slice(0, 1)) {
      assert.equal((await request(app).delete(`/auth/sessions/${s.sessionId}`).set(bearer(u.token))).status, 200);
    }
    const statuses = [(await refresh(u.cookie)).status, (await refresh(cookieOf(second))).status];
    assert.deepEqual(statuses.sort(), [200, 401]);

    const v = await signup();
    await request(app).post('/auth/logout-all').set(bearer(v.token));
    assert.equal((await refresh(v.cookie)).status, 401);
  });

  await t.test('refresh uses the current role and rejects deleted users', async () => {
    const u = await signup();
    await User.updateOne({ _id: u.id }, { role: 'admin' });
    const promoted = await refresh(u.cookie);
    assert.equal(promoted.body.user.role, 'admin');
    await User.deleteOne({ _id: u.id });
    assert.equal((await refresh(cookieOf(promoted))).status, 401);
  });
});
