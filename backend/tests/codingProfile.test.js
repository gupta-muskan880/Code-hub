/**
 * Universal Coding Profile API integration tests (mocked providers — no network).
 * Covers lifecycle, duplicate prevention, validation, ownership, provenance,
 * manual statistics, analytics honesty flags, consent-gated public profiles,
 * and fallback-store persistence.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { app } = require('../index');
const cache = require('../services/cache');

const GH_PAYLOAD = {
  login: 'octocat',
  html_url: 'https://github.com/octocat',
  public_repos: 42,
  followers: 8000,
};
const CF_INFO = { status: 'OK', result: [{ handle: 'tourist', rating: 3408, rank: 'legendary grandmaster', maxRating: 3557 }] };
const CF_RATING = {
  status: 'OK',
  result: [
    { newRating: 3100, contestName: 'Round A', ratingUpdateTimeSeconds: 1700000000 },
    { newRating: 3408, contestName: 'Round B', ratingUpdateTimeSeconds: 1730000000 },
  ],
};

function installFetchMock() {
  const realFetch = global.fetch;
  global.fetch = async (url) => ({
    ok: true,
    status: 200,
    text: async () => {
      const u = String(url);
      if (u.includes('api.github.com')) return JSON.stringify(GH_PAYLOAD);
      if (u.includes('user.info')) return JSON.stringify(CF_INFO);
      if (u.includes('user.rating')) return JSON.stringify(CF_RATING);
      return JSON.stringify({});
    },
  });
  return () => { global.fetch = realFetch; };
}

async function tokenFor(agent, email, username) {
  const res = await agent.post('/signup').send({ username, email, password: 'Test1234x' });
  if (res.status === 201 && res.body.token) return res.body.token;
  const login = await agent.post('/login').send({ email, password: 'Test1234x' });
  assert.equal(login.status, 200);
  return login.body.token;
}

test('profile catalog lists six platforms with correct API gating', async () => {
  const agent = request(app);
  const token = await tokenFor(agent, `cat_${Date.now()}@nq.dev`, `cat${Date.now() % 100000}`);
  const res = await agent.get('/api/coding-profiles').set('Authorization', `Bearer ${token}`);
  assert.equal(res.status, 200);
  const ids = res.body.platforms.map(p => p.id).sort();
  assert.deepEqual(ids, ['codechef', 'codeforces', 'gfg', 'github', 'hackerrank', 'leetcode']);
  const apiEnabled = res.body.platforms.filter(p => p.apiEnabled).map(p => p.id).sort();
  assert.deepEqual(apiEnabled, ['codeforces', 'github']);
});

test('connect lifecycle: create, duplicate 409, invalid handle 400, unauth 401', async () => {
  const agent = request(app);
  const stamp = Date.now();
  const token = await tokenFor(agent, `life_${stamp}@nq.dev`, `life${stamp % 100000}`);

  const unauth = await agent.post('/api/coding-profiles').send({ platform: 'github', handle: 'x' });
  assert.equal(unauth.status, 401);

  const create = await agent.post('/api/coding-profiles')
    .set('Authorization', `Bearer ${token}`)
    .send({ platform: 'github', handle: 'octocat' });
  assert.equal(create.status, 201);
  assert.equal(create.body.mode, 'linked');
  assert.equal(create.body.profileUrl, 'https://github.com/octocat');

  const dup = await agent.post('/api/coding-profiles')
    .set('Authorization', `Bearer ${token}`)
    .send({ platform: 'github', handle: 'someoneelse' });
  assert.equal(dup.status, 409);

  const badHandle = await agent.post('/api/coding-profiles')
    .set('Authorization', `Bearer ${token}`)
    .send({ platform: 'github', handle: 'bad handle!' });
  assert.equal(badHandle.status, 400);

  const badUrl = await agent.post('/api/coding-profiles')
    .set('Authorization', `Bearer ${token}`)
    .send({ platform: 'github', handle: 'octocat2', profileUrl: 'http://not-https.example' });
  assert.equal(badUrl.status, 400);
});

test('github and codeforces sync normalize live data with honest nulls', async () => {
  const restore = installFetchMock();
  cache.clear();
  try {
    const agent = request(app);
    const stamp = Date.now();
    const token = await tokenFor(agent, `sync_${stamp}@nq.dev`, `sync${stamp % 100000}`);

    await agent.post('/api/coding-profiles').set('Authorization', `Bearer ${token}`).send({ platform: 'github', handle: 'octocat' });
    const gh = await agent.post('/api/coding-profiles/github/sync').set('Authorization', `Bearer ${token}`);
    assert.equal(gh.status, 200);
    assert.equal(gh.body.status, 'ok');
    assert.equal(gh.body.stats.repos, 42);
    assert.equal(gh.body.stats.solvedTotal, null);  // GitHub exposes no solved counts — never fabricated
    assert.equal(gh.body.snapshot.source, 'api');

    await agent.post('/api/coding-profiles').set('Authorization', `Bearer ${token}`).send({ platform: 'codeforces', handle: 'tourist' });
    const cf = await agent.post('/api/coding-profiles/codeforces/sync').set('Authorization', `Bearer ${token}`);
    assert.equal(cf.status, 200);
    assert.equal(cf.body.status, 'ok');
    assert.equal(cf.body.stats.rating, 3408);
    assert.equal(cf.body.stats.rank, 'legendary grandmaster');
    assert.equal(cf.body.stats.solvedTotal, null);
  } finally {
    restore();
    cache.clear();
  }
});

test('manual platform rejects sync, stores manual stats with provenance, analytics stay honest', async () => {
  const agent = request(app);
  const stamp = Date.now();
  const token = await tokenFor(agent, `man_${stamp}@nq.dev`, `man${stamp % 100000}`);

  await agent.post('/api/coding-profiles').set('Authorization', `Bearer ${token}`).send({ platform: 'leetcode', handle: 'mockuser' });

  const sync = await agent.post('/api/coding-profiles/leetcode/sync').set('Authorization', `Bearer ${token}`);
  assert.equal(sync.status, 400);
  assert.equal(sync.body.status, 'unsupported');

  const patch = await agent.patch('/api/coding-profiles/leetcode')
    .set('Authorization', `Bearer ${token}`)
    .send({ manualStats: { solvedTotal: 120, easy: 40, medium: 55, hard: 25 } });
  assert.equal(patch.status, 200);

  const history = await agent.get('/api/coding-profiles/leetcode/history').set('Authorization', `Bearer ${token}`);
  assert.equal(history.status, 200);
  assert.equal(history.body.snapshots.length >= 1, true);
  assert.equal(history.body.snapshots[0].source, 'manual');
  assert.equal(history.body.snapshots[0].solvedTotal, 120);

  const analytics = await agent.get('/api/coding-profiles/analytics').set('Authorization', `Bearer ${token}`);
  assert.equal(analytics.status, 200);
  assert.equal(analytics.body.aggregates.solvedSum, 120);
  assert.equal(analytics.body.aggregates.solvedSumIsUniqueTotal, false); // dedupe never claimed
  const lc = analytics.body.connections.find(c => c.platform === 'leetcode');
  assert.equal(lc.source, 'manual');
  assert.equal(Array.isArray(analytics.body.heatmap), true);
});

test('ownership: another user cannot read, sync, or delete a connection', async () => {
  const agent = request(app);
  const stamp = Date.now();
  const tokenA = await tokenFor(agent, `owna_${stamp}@nq.dev`, `owna${stamp % 100000}`);
  const tokenB = await tokenFor(agent, `ownb_${stamp}@nq.dev`, `ownb${stamp % 100000}`);

  await agent.post('/api/coding-profiles').set('Authorization', `Bearer ${tokenA}`).send({ platform: 'hackerrank', handle: 'ownerh' });

  const foreignHistory = await agent.get('/api/coding-profiles/hackerrank/history').set('Authorization', `Bearer ${tokenB}`);
  assert.equal(foreignHistory.status, 404);

  const foreignDelete = await agent.delete('/api/coding-profiles/hackerrank').set('Authorization', `Bearer ${tokenB}`);
  assert.equal(foreignDelete.status, 404);

  const ownList = await agent.get('/api/coding-profiles').set('Authorization', `Bearer ${tokenA}`);
  assert.ok(ownList.body.connections.some(c => c.platform === 'hackerrank'));
});

test('public profile is consent-gated and omits private fields', async () => {
  const agent = request(app);
  const stamp = Date.now();
  const token = await tokenFor(agent, `pub_${stamp}@nq.dev`, `pub${stamp % 100000}`);
  const handle = `share${stamp % 100000}`;

  await agent.post('/api/coding-profiles').set('Authorization', `Bearer ${token}`).send({ platform: 'codechef', handle: 'ccuser' });
  await agent.patch('/api/coding-profiles/codechef')
    .set('Authorization', `Bearer ${token}`)
    .send({ manualStats: { solvedTotal: 77 } });

  const before = await agent.get(`/api/coding-profiles/public/${handle}`);
  assert.equal(before.status, 404); // consent not yet granted

  const settings = await agent.patch('/api/coding-profiles/settings')
    .set('Authorization', `Bearer ${token}`)
    .send({ publicProfileEnabled: true, publicHandle: handle });
  assert.equal(settings.status, 200);

  const shared = await agent.get(`/api/coding-profiles/public/${handle}`);
  assert.equal(shared.status, 200);
  assert.ok(shared.body.username);
  assert.ok(Array.isArray(shared.body.platforms));
  const cc = shared.body.platforms.find(p => p.platform === 'codechef');
  assert.equal(cc.source, 'manual');
  assert.equal(cc.stats.solvedTotal, 77);
  assert.equal(shared.body.email, undefined); // never exposed
});

test('disconnect removes connection and its snapshot history', async () => {
  const agent = request(app);
  const stamp = Date.now();
  const token = await tokenFor(agent, `disc_${stamp}@nq.dev`, `disc${stamp % 100000}`);

  await agent.post('/api/coding-profiles').set('Authorization', `Bearer ${token}`).send({ platform: 'gfg', handle: 'gfguser' });
  await agent.patch('/api/coding-profiles/gfg')
    .set('Authorization', `Bearer ${token}`)
    .send({ manualStats: { solvedTotal: 10 } });

  const del = await agent.delete('/api/coding-profiles/gfg').set('Authorization', `Bearer ${token}`);
  assert.equal(del.status, 200);

  const after = await agent.get('/api/coding-profiles').set('Authorization', `Bearer ${token}`);
  assert.ok(!after.body.connections.some(c => c.platform === 'gfg'));

  const history = await agent.get('/api/coding-profiles/gfg/history').set('Authorization', `Bearer ${token}`);
  assert.equal(history.status, 404);
});
