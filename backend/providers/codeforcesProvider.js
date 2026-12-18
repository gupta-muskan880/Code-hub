const { fetchJson } = require('../services/httpClient');
const cache = require('../services/cache');

const API_BASE = 'https://codeforces.com/api';

/**
 * Official Codeforces API provider.
 * user.info exposes rating/rank; user.rating exposes rating-change history.
 * Solved-problem counts are NOT part of the API contract — solvedTotal stays null.
 */
async function fetchProfile(handle) {
  const info = await cache.wrap(`codeforces:user:${handle}`, () =>
    fetchJson(`${API_BASE}/user.info?handles=${encodeURIComponent(handle)}`, { timeoutMs: 8000, retries: 1 })
  );

  if (info?.status !== 'OK' || !Array.isArray(info.result) || info.result.length === 0) {
    const err = new Error('Codeforces profile not found');
    err.status = 404;
    throw err;
  }
  const u = info.result[0];

  // Rating history is best-effort: a missing/empty history must not fail the sync.
  let ratingHistory = [];
  try {
    const rating = await cache.wrap(`codeforces:rating:${handle}`, () =>
      fetchJson(`${API_BASE}/user.rating?handle=${encodeURIComponent(handle)}`, { timeoutMs: 8000, retries: 0 })
    );
    if (rating?.status === 'OK' && Array.isArray(rating.result)) {
      ratingHistory = rating.result
        .slice(-10)
        .map((c) => ({
          rating: typeof c.newRating === 'number' ? c.newRating : null,
          contest: c.contestName || null,
          at: typeof c.ratingUpdateTimeSeconds === 'number'
            ? new Date(c.ratingUpdateTimeSeconds * 1000).toISOString()
            : null,
        }));
    }
  } catch {
    ratingHistory = [];
  }

  return {
    handle: u.handle,
    profileUrl: `https://codeforces.com/profile/${u.handle}`,
    stats: {
      solvedTotal: null,
      easy: null,
      medium: null,
      hard: null,
      rating: typeof u.rating === 'number' ? u.rating : null,
      rank: typeof u.rank === 'string' ? u.rank : null,
      contestsCount: typeof u.maxRating === 'number'
        ? (Array.isArray(ratingHistory) ? ratingHistory.length : null)
        : null,
      repos: null,
      contributionsLastYear: null,
      followers: null,
      extra: {
        maxRating: typeof u.maxRating === 'number' ? u.maxRating : null,
        maxRank: typeof u.maxRank === 'string' ? u.maxRank : null,
        ratingHistory,
      },
    },
  };
}

module.exports = { fetchProfile };
