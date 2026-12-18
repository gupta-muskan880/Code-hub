const { fetchJson } = require('../services/httpClient');
const cache = require('../services/cache');

const API_BASE = 'https://api.github.com';

/**
 * GitHub REST provider (public users endpoint).
 * Available without auth (60 req/h per IP); optional GITHUB_API_TOKEN raises limits.
 * NOTE: the REST users endpoint does NOT expose yearly contribution counts —
 * contributionsLastYear stays null rather than being fabricated.
 */
async function fetchProfile(handle) {
  const headers = {};
  if (process.env.GITHUB_API_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_API_TOKEN}`;
  }

  const data = await cache.wrap(`github:user:${handle.toLowerCase()}`, () =>
    fetchJson(`${API_BASE}/users/${encodeURIComponent(handle)}`, { headers, timeoutMs: 8000, retries: 1 })
  );

  if (!data || typeof data.login !== 'string') {
    const err = new Error('GitHub profile not found');
    err.status = 404;
    throw err;
  }

  return {
    handle: data.login,
    profileUrl: data.html_url || `https://github.com/${data.login}`,
    stats: {
      solvedTotal: null,               // not exposed by GitHub
      easy: null,
      medium: null,
      hard: null,
      rating: null,
      rank: null,
      contestsCount: null,
      repos: typeof data.public_repos === 'number' ? data.public_repos : null,
      contributionsLastYear: null,      // requires GraphQL/HTML scraping — unavailable here
      followers: typeof data.followers === 'number' ? data.followers : null,
      extra: {
        name: data.name || null,
        bio: data.bio || null,
        publicGists: typeof data.public_gists === 'number' ? data.public_gists : null,
      },
    },
  };
}

module.exports = { fetchProfile };
