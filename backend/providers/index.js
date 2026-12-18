/**
 * Platform registry — the single authority for which platforms support live
 * synchronization versus manual statistics + profile links.
 *
 * apiEnabled platforms expose a `provider.fetchProfile(handle)` returning the
 * normalized contract { handle, profileUrl, stats{...nullable} }.
 * Manual platforms (no authorized public API) never fabricate data: statistics
 * are user-entered with explicit 'manual' provenance.
 */

const githubProvider = require('./githubProvider');
const codeforcesProvider = require('./codeforcesProvider');

const HANDLE_RE = /^[A-Za-z0-9_-]{1,39}$/;

const registry = {
  github: {
    apiEnabled: true,
    label: 'GitHub',
    provider: githubProvider,
    profileUrlTemplate: (handle) => `https://github.com/${handle}`,
    handleRe: HANDLE_RE,
  },
  codeforces: {
    apiEnabled: true,
    label: 'Codeforces',
    provider: codeforcesProvider,
    profileUrlTemplate: (handle) => `https://codeforces.com/profile/${handle}`,
    handleRe: HANDLE_RE,
  },
  leetcode: {
    apiEnabled: false, // no authorized public API — link + manual stats only
    label: 'LeetCode',
    profileUrlTemplate: (handle) => `https://leetcode.com/u/${handle}/`,
    handleRe: HANDLE_RE,
  },
  gfg: {
    apiEnabled: false,
    label: 'GeeksforGeeks',
    profileUrlTemplate: (handle) => `https://www.geeksforgeeks.org/user/${handle}/`,
    handleRe: HANDLE_RE,
  },
  hackerrank: {
    apiEnabled: false,
    label: 'HackerRank',
    profileUrlTemplate: (handle) => `https://www.hackerrank.com/profile/${handle}`,
    handleRe: HANDLE_RE,
  },
  codechef: {
    apiEnabled: false,
    label: 'CodeChef',
    profileUrlTemplate: (handle) => `https://www.codechef.com/users/${handle}`,
    handleRe: HANDLE_RE,
  },
};

function getPlatform(platform) {
  return registry[platform] || null;
}

function listPlatforms() {
  return Object.entries(registry).map(([id, cfg]) => ({
    id,
    label: cfg.label,
    apiEnabled: cfg.apiEnabled,
  }));
}

module.exports = { registry, getPlatform, listPlatforms };
