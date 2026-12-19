'use strict';
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { createHarness, decodeJwt } = require('./helpers');

for (const mode of ['fallback', 'mongo']) {
  describe(`Task 01 — signup privilege escalation [${mode}]`, () => {
    let h;
    before(async () => { h = await createHarness(mode); });
    after(async () => { await h.close(); });

    const creds = (n, extra = {}) => ({ username: `user_${n}`, email: `user_${n}@test.invalid`, password: 'Passw0rdTest1', ...extra });

    it('normal signup creates a regular user and leaks no credentials', async () => {
      const r = await h.call('POST', '/signup', { body: creds('normal') });
      assert.equal(r.status, 201);
      assert.equal(r.body.user.role, 'user');
      assert.equal(h.findStored('user_normal@test.invalid').role, 'user');
      const raw = JSON.stringify(r.body).toLowerCase();
      assert.ok(!raw.includes('passw0rdtest1'));
      assert.ok(!('password' in r.body.user) && !('passwordHash' in r.body.user));
      assert.ok(!raw.includes('$2a$') && !raw.includes('$2b$'));
    });

    it('client-supplied role:"admin" does NOT create an administrator', async () => {
      const r = await h.call('POST', '/signup', { body: creds('adminrole', { role: 'admin' }) });
      assert.equal(r.status, 201);
      assert.equal(r.body.user.role, 'user');
      assert.equal(h.findStored('user_adminrole@test.invalid').role, 'user');
      const adminApi = await h.call('GET', '/admin/users', { token: r.body.token });
      assert.equal(adminApi.status, 403);
    });

    it('other privilege-related fields cannot grant admin permissions', async () => {
      const extras = {
        role: 'ADMIN', roles: ['admin'], isAdmin: true, is_admin: true, admin: true,
        permissions: ['*'], scope: 'admin', _id: 'user_admin_1',
      };
      const r = await h.call('POST', '/signup', { body: creds('extras', extras) });
      assert.equal(r.status, 201);
      assert.equal(r.body.user.role, 'user');
      const stored = h.findStored('user_extras@test.invalid');
      assert.equal(stored.role, 'user');
      for (const k of ['roles', 'isAdmin', 'is_admin', 'admin', 'permissions', 'scope']) {
        assert.equal(stored[k], undefined, `unexpected field persisted: ${k}`);
      }
      assert.notEqual(String(stored._id), 'user_admin_1');
      const decoded = decodeJwt(r.body.token);
      assert.equal(decoded.role, 'user');
      assert.equal(decoded.isAdmin, undefined);
    });

    it('JWT carries only the server-assigned role and expected claims', async () => {
      const r = await h.call('POST', '/signup', { body: creds('jwt', { role: 'admin' }) });
      const d = jwt.verify(r.body.token, process.env.JWT_SECRET);
      assert.equal(d.role, 'user');
      assert.deepEqual(Object.keys(d).sort(), ['email', 'exp', 'iat', 'id', 'role', 'username']);
    });

    it('login still works, and its JWT role is the stored (user) role', async () => {
      await h.call('POST', '/signup', { body: creds('login', { role: 'admin' }) });
      const ok = await h.call('POST', '/login', { body: { email: 'user_login@test.invalid', password: 'Passw0rdTest1' } });
      assert.equal(ok.status, 200);
      assert.equal(decodeJwt(ok.body.token).role, 'user');
      const bad = await h.call('POST', '/login', { body: { email: 'user_login@test.invalid', password: 'wrong-pass-1' } });
      assert.equal(bad.status, 401);
    });

    it('duplicate email is still rejected', async () => {
      await h.call('POST', '/signup', { body: creds('dup') });
      const r = await h.call('POST', '/signup', { body: creds('dup') });
      assert.equal(r.status, 400);
    });

    it('normal users are forbidden from admin-only APIs', async () => {
      const s = await h.call('POST', '/signup', { body: creds('plain') });
      assert.equal((await h.call('GET', '/admin/users', { token: s.body.token })).status, 403);
      assert.equal((await h.call('POST', '/problems', { token: s.body.token, body: { title: 'x' } })).status, 403);
    });

    it('unauthenticated / invalid / forged tokens are rejected (401)', async () => {
      assert.equal((await h.call('GET', '/admin/users')).status, 401);
      assert.equal((await h.call('POST', '/problems', { body: { title: 'x' } })).status, 401);
      assert.equal((await h.call('GET', '/admin/users', { token: 'not.a.jwt' })).status, 401);
      const forged = jwt.sign({ id: 'x', email: 'a@b.c', role: 'admin', username: 'x' }, 'some-other-secret');
      assert.equal((await h.call('GET', '/admin/users', { token: forged })).status, 401);
    });

    it('a pre-existing legitimate administrator keeps access', async () => {
      await h.seedAdmin({ email: 'legit_admin@test.invalid', password: 'AdminPassw0rd1' });
      const l = await h.call('POST', '/login', { body: { email: 'legit_admin@test.invalid', password: 'AdminPassw0rd1' } });
      assert.equal(l.status, 200);
      assert.equal(l.body.user.role, 'admin');
      assert.equal(decodeJwt(l.body.token).role, 'admin');
      const list = await h.call('GET', '/admin/users', { token: l.body.token });
      assert.equal(list.status, 200);
      assert.ok(Array.isArray(list.body));
      const raw = JSON.stringify(list.body);
      assert.ok(!raw.includes('$2a$') && !raw.includes('$2b$'), 'admin user list must not expose hashes');
      const create = await h.call('POST', '/problems', { token: l.body.token, body: { title: 'Admin Created', difficulty: 'Easy' } });
      assert.ok(![401, 403].includes(create.status), `admin was blocked: ${create.status}`);
    });

    it('/me never exposes password material', async () => {
      const s = await h.call('POST', '/signup', { body: creds('me') });
      const me = await h.call('GET', '/me', { token: s.body.token });
      assert.equal(me.status, 200);
      const raw = JSON.stringify(me.body);
      assert.ok(!raw.includes('$2a$') && !raw.includes('$2b$'));
    });
  });
}
