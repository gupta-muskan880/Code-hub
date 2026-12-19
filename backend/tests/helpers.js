'use strict';
// Test harness for auth/authorization tests.
// Uses only Node built-ins (node:test, fetch) — no new dependencies.
// Runs the REAL auth + problems routers against either:
//   - 'fallback': the development JSON fallback store (isolated temp file), or
//   - 'mongo'   : the Mongo code path, with an in-memory fake User model (no real DB is touched).
const path = require('path');
const os = require('os');
const fs = require('fs');
const http = require('http');
const express = require('express');
const bcrypt = require('bcryptjs');

const BACKEND = path.join(__dirname, '..');
const resolve = (rel) => require.resolve(path.join(BACKEND, rel));

process.env.JWT_SECRET = 'test-only-secret-not-used-anywhere-else';
process.env.NODE_ENV = 'test';

// Real Mongoose models must be compiled exactly once per process, so models/ are never purged.
// Only routes + db.js are reloaded, so each harness binds fresh to its own db/User stubs.
function purge() {
  for (const k of Object.keys(require.cache)) {
    if (k.startsWith(path.join(BACKEND, 'routes')) || k === resolve('db.js')) delete require.cache[k];
  }
}

function makeFakeUserModel() {
  const rows = [];
  class User {
    constructor(doc) { Object.assign(this, doc); this._id = 'mongo_' + (rows.length + 1); }
    async save() {
      this.password = await bcrypt.hash(this.password, 4); // mimics the real pre-save hook
      if (!this.role) this.role = 'user';                  // mimics schema default
      rows.push(this);
      return this;
    }
    async comparePassword(p) { return bcrypt.compare(p, this.password); }
    static async findOne(q) { return rows.find((r) => r.email === q.email) || null; }
    // Honour select('-password') like real Mongoose, so the tests exercise the route's real projection.
    static project(row, sel) {
      if (!row || sel !== '-password') return row;
      const { password, ...rest } = row; return rest;
    }
    static findById(id) { return { select: async (sel) => User.project(rows.find((r) => r._id === id) || null, sel) }; }
    static find() { return { select: async (sel) => rows.map((r) => User.project(r, sel)) }; }
  }
  User.__rows = rows;
  return User;
}

async function createHarness(mode) {
  const userPath = resolve('models/User.js');
  const probPath = resolve('models/Problem.js');
  require(userPath); require(probPath); // compile real models once
  const originals = { user: require.cache[userPath], prob: require.cache[probPath] };
  purge();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nq-test-'));
  process.env.LOCAL_DB_PATH = path.join(tmp, 'local_db.json'); // never the real dev store
  let FakeUser = null;

  if (mode === 'mongo') {
    FakeUser = makeFakeUserModel();
    const dbPath = resolve('db.js');
    const realDb = require(dbPath); // loads (does not connect)
    require.cache[dbPath].exports = { ...realDb, isDBConnected: () => true };
    require.cache[userPath] = { id: userPath, filename: userPath, loaded: true, exports: FakeUser };
    // Problem model is only touched on the admin create path; stub it so no Mongo is needed.
    class FakeProblem { constructor(d) { Object.assign(this, d); } async save() { return this; } }
    require.cache[probPath] = { id: probPath, filename: probPath, loaded: true, exports: FakeProblem };
  }

  const { router: authRouter } = require(resolve('routes/auth.js'));
  const problemsRouter = require(resolve('routes/problems.js'));
  const db = require(resolve('db.js'));

  const app = express();
  app.use(express.json({ limit: '50kb' }));
  app.use('/', authRouter);
  app.use('/problems', problemsRouter);
  app.use((err, req, res, next) => res.status(err.status || 500).json({ message: err.message })); // test-only

  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;

  const call = async (method, url, { body, token } = {}) => {
    const res = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    let json = null; try { json = await res.json(); } catch {}
    return { status: res.status, body: json };
  };

  // Seeds a legitimate administrator directly in the isolated store (simulates a pre-existing admin).
  const seedAdmin = async ({ email, password, username = 'seeded_admin' }) => {
    if (mode === 'mongo') {
      const u = new FakeUser({ username, email, password, role: 'admin' });
      await u.save();
    } else {
      const store = db.getFallbackStore();
      store.users.push({
        _id: 'admin_' + Date.now(), username, email,
        passwordHash: bcrypt.hashSync(password, 4), role: 'admin', createdAt: new Date().toISOString(),
      });
    }
  };

  // Returns the stored record for an email, from whichever backing store is active.
  const findStored = (email) => (mode === 'mongo'
    ? FakeUser.__rows.find((r) => r.email === email)
    : db.getFallbackStore().users.find((u) => u.email === email));

  const close = async () => { require.cache[userPath] = originals.user; require.cache[probPath] = originals.prob; await new Promise((r) => server.close(r)); fs.rmSync(tmp, { recursive: true, force: true }); };
  return { call, seedAdmin, findStored, close, mode };
}

const decodeJwt = (t) => JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString());
module.exports = { createHarness, decodeJwt };
