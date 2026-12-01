'use strict';

const CodingStatsSnapshot = require('../models/CodingStatsSnapshot');

const PLATFORM_ENUM = ['github', 'codeforces', 'leetcode', 'gfg', 'hackerrank', 'codechef'];
const USERNAME_REGEX = /^[a-zA-Z0-9_.-]+$/;

/**
 * Fetch a URL with an AbortController timeout.
 * SECURITY: only called with hardcoded URL prefixes — never with user-supplied URLs.
 */
async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Build GitHub request headers, optionally adding a Bearer token.
 */
function githubHeaders() {
  const headers = {
    'User-Agent': 'NexQode-App',
    'Accept': 'application/vnd.github.v3+json',
  };
  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

/**
 * Sync GitHub stats for a user.
 */
async function syncGitHub(userId, username) {
  if (!USERNAME_REGEX.test(username)) {
    throw new Error('Invalid username');
  }

  const headers = githubHeaders();

  // Fetch user profile
  const profileRes = await fetchWithTimeout(
    `https://api.github.com/users/${username}`,
    { headers },
    8000
  );
  if (profileRes.status === 404) throw new Error('GitHub user not found');
  if (profileRes.status === 429) throw new Error('GitHub rate limit exceeded');
  if (!profileRes.ok) throw new Error(`GitHub API error: ${profileRes.status}`);
  const profileData = await profileRes.json();

  // Fetch repos
  const reposRes = await fetchWithTimeout(
    `https://api.github.com/users/${username}/repos?per_page=100&sort=updated`,
    { headers },
    8000
  );
  if (!reposRes.ok) throw new Error(`GitHub repos API error: ${reposRes.status}`);

  const publicRepos = profileData.public_repos ?? 0;
  const followers = profileData.followers ?? 0;

  await CodingStatsSnapshot.create({
    userId,
    platform: 'github',
    publicRepos,
    followers,
  });

  return {
    publicRepos,
    followers,
    name: profileData.name,
    avatarUrl: profileData.avatar_url,
    profileUrl: profileData.html_url,
  };
}

/**
 * Sync Codeforces stats for a user.
 */
async function syncCodeforces(userId, username) {
  if (!USERNAME_REGEX.test(username)) {
    throw new Error('Invalid username');
  }

  const res = await fetchWithTimeout(
    `https://codeforces.com/api/user.info?handles=${username}`,
    {},
    8000
  );
  if (!res.ok) throw new Error(`Codeforces API error: ${res.status}`);

  const data = await res.json();
  if (data.status !== 'OK') {
    throw new Error(`Codeforces API returned status: ${data.status} — ${data.comment || ''}`);
  }

  const user = data.result[0];
  const maxRating = user.maxRating ?? null;
  const rank = user.rank ?? null;
  const contribution = user.contribution ?? null;

  await CodingStatsSnapshot.create({
    userId,
    platform: 'codeforces',
    contestRating: maxRating,
    contributions: contribution,
  });

  return { rating: maxRating, rank, contribution };
}

/**
 * Dispatch sync to the correct platform handler.
 * Returns { error } on failure instead of throwing.
 */
async function syncPlatform(userId, platform, username) {
  if (!PLATFORM_ENUM.includes(platform)) {
    throw new Error(`Unknown platform: ${platform}`);
  }

  try {
    if (platform === 'github') return await syncGitHub(userId, username);
    if (platform === 'codeforces') return await syncCodeforces(userId, username);
    // Manual-only platforms
    return { manual: true, message: 'Manual sync only — no official public API available' };
  } catch (err) {
    return { error: err.message };
  }
}

module.exports = { syncGitHub, syncCodeforces, syncPlatform, fetchWithTimeout, githubHeaders };
