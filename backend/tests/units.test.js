/**
 * Unit tests: provider normalization, cache TTL, heatmap bucketing, production
 * fallback guard contract.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const cache = require('../services/cache');
const { buildDailyCounts, toISODate } = require('../services/heatmap');
const githubProvider = require('../providers/githubProvider');
const codeforcesProvider = require('../providers/codeforcesProvider');

function mockFetch(handler) {
  const real = global.fetch;
  global.fetch = handler;
  return () => { global.fetch = real; };
}

test('github provider normalization maps fields and preserves honest nulls', async () => {
  cache.clear();
  const restore = mockFetch(async () => ({
    ok: true, status: 200,
    text: async () => JSON.stringify({
      login: 'octocat', html_url: 'https://github.com/octocat',
      public_repos: 7, followers: 900,
    }),
  }));
  try {
    const result = await githubProvider.fetchProfile('octocat');
    assert.equal(result.handle, 'octocat');
    assert.equal(result.profileUrl, 'https://github.com/octocat');
    assert.equal(result.stats.repos, 7);
    assert.equal(result.stats.solvedTotal, null);
    assert.equal(result.stats.contributionsLastYear, null); // REST endpoint cannot provide it
  } finally {
    restore();
    cache.clear();
  }
});

test('github provider surfaces 404 for missing profiles', async () => {
  cache.clear();
  const restore = mockFetch(async () => ({ ok: false, status: 404, text: async () => '{}' }));
  try {
    await assert.rejects(() => githubProvider.fetchProfile('ghost'), (err) => err.status === 404);
  } finally {
    restore();
    cache.clear();
  }
});

test('codeforces provider normalization maps rating/rank/history and nulls solves', async () => {
  cache.clear();
  const restore = mockFetch(async (url) => ({
    ok: true, status: 200,
    text: async () => {
      const u = String(url);
      if (u.includes('user.info')) return JSON.stringify({ status: 'OK', result: [{ handle: 'tourist', rating: 3408, rank: 'legendary grandmaster', maxRating: 3557 }] });
      if (u.includes('user.rating')) return JSON.stringify({
        status: 'OK',
        result: [{ newRating: 3408, contestName: 'Round B', ratingUpdateTimeSeconds: 1730000000 }],
      });
      return '{}';
    },
  }));
  try {
    const result = await codeforcesProvider.fetchProfile('tourist');
    assert.equal(result.handle, 'tourist');
    assert.equal(result.stats.rating, 3408);
    assert.equal(result.stats.rank, 'legendary grandmaster');
    assert.equal(result.stats.solvedTotal, null);
    assert.equal(result.stats.extra.maxRating, 3557);
    assert.equal(result.stats.extra.ratingHistory.length, 1);
    assert.equal(result.stats.extra.ratingHistory[0].rating, 3408);
    assert.equal(typeof result.stats.extra.ratingHistory[0].at, 'string');
  } finally {
    restore();
    cache.clear();
  }
});

test('cache honors TTL expiry and wraps producers', async () => {
  cache.clear();
  cache.set('k', 'v1', 5);
  assert.equal(cache.get('k'), 'v1');
  await new Promise(r => setTimeout(r, 20));
  assert.equal(cache.get('k'), null, 'expired entry must be evicted');

  let calls = 0;
  const produced = await cache.wrap('k2', async () => { calls++; return 'computed'; }, 5000);
  assert.equal(produced, 'computed');
  await cache.wrap('k2', async () => { calls++; return 'second'; }, 5000);
  assert.equal(calls, 1, 'wrap must serve the cached value without re-invoking the producer');
});

test('heatmap buckets UTC days and emits a zero-filled trailing window', () => {
  const now = new Date();
  const days = buildDailyCounts([now.toISOString(), now.toISOString(), new Date(0).toISOString()], 7);
  assert.equal(days.length, 7);
  const todayKey = toISODate(now);
  const today = days.find(d => d.date === todayKey);
  assert.equal(today.count, 2);
  assert.ok(days.every(d => /^\d{4}-\d{2}-\d{2}$/.test(d.date)));
});
