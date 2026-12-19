const BADGES = Object.freeze([
  { id: 'first_solve', name: 'First Blood', icon: '🩸', description: 'Solved your first problem!' },
  { id: 'easy_5', name: 'Warm Up', icon: '🔥', description: 'Solved 5 Easy problems' },
  { id: 'easy_20', name: 'Easy Rider', icon: '🚀', description: 'Solved 20 Easy problems' },
  { id: 'medium_5', name: 'Getting Serious', icon: '💪', description: 'Solved 5 Medium problems' },
  { id: 'medium_20', name: 'Problem Crusher', icon: '⚡', description: 'Solved 20 Medium problems' },
  { id: 'hard_1', name: 'Hard Mode', icon: '💎', description: 'Solved your first Hard problem!' },
  { id: 'hard_10', name: 'Elite Coder', icon: '👑', description: 'Solved 10 Hard problems' },
  { id: 'streak_3', name: 'On Fire', icon: '🔥', description: '3 day solving streak!' },
  { id: 'streak_7', name: 'Week Warrior', icon: '🗓', description: '7 day solving streak!' },
  { id: 'streak_30', name: 'Monthly Master', icon: '🏆', description: '30 day solving streak!' },
  { id: 'bookmark_10', name: 'Bookworm', icon: '📚', description: 'Bookmarked 10 problems' },
  { id: 'total_50', name: 'Half Century', icon: '🎯', description: 'Solved 50 problems total!' },
  { id: 'total_100', name: 'Centurion', icon: '💯', description: 'Solved 100 problems total!' },
]);

function checkAndAwardBadges(userData) {
  const earned = new Set((userData.badges || []).map((b) => b.id));
  const newBadges = [];
  const solved = (userData.solvedProblems || []).length;
  const easy = userData.easyCount || 0;
  const medium = userData.mediumCount || 0;
  const hard = userData.hardCount || 0;
  const streak = userData.streak || 0;
  const bookmarks = (userData.bookmarks || []).length;

  const checks = [
    { id: 'first_solve', condition: solved >= 1 },
    { id: 'easy_5', condition: easy >= 5 },
    { id: 'easy_20', condition: easy >= 20 },
    { id: 'medium_5', condition: medium >= 5 },
    { id: 'medium_20', condition: medium >= 20 },
    { id: 'hard_1', condition: hard >= 1 },
    { id: 'hard_10', condition: hard >= 10 },
    { id: 'streak_3', condition: streak >= 3 },
    { id: 'streak_7', condition: streak >= 7 },
    { id: 'streak_30', condition: streak >= 30 },
    { id: 'bookmark_10', condition: bookmarks >= 10 },
    { id: 'total_50', condition: solved >= 50 },
    { id: 'total_100', condition: solved >= 100 },
  ];

  const nowIso = new Date().toISOString();
  for (const check of checks) {
    if (check.condition && !earned.has(check.id)) {
      const badge = BADGES.find((b) => b.id === check.id);
      if (badge) {
        newBadges.push({ ...badge, earnedAt: nowIso });
        earned.add(check.id);
      }
    }
  }
  return newBadges;
}

function toUtcDayKey(dateInput = new Date()) {
  const d = new Date(dateInput);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Compute updated UTC streak count consistently across MongoDB and fallback stores.
 */
function updateStreakUTC(userData, now = new Date()) {
  const todayUtc = toUtcDayKey(now);
  const lastUtc = userData.lastSolvedDate ? toUtcDayKey(userData.lastSolvedDate) : null;
  const diffDays = lastUtc === null ? null : Math.round((todayUtc - lastUtc) / 86400000);

  if (diffDays === null || diffDays > 1) {
    userData.streak = 1;
  } else if (diffDays === 1) {
    userData.streak = (userData.streak || 0) + 1;
  }
  // If diffDays === 0 (already solved today UTC), preserve current streak
  userData.lastSolvedDate = now;
  return userData.streak;
}

function createEmptyUserData(userId) {
  return {
    userId,
    bookmarks: [],
    notes: [],
    solvedProblems: [],
    easyCount: 0,
    mediumCount: 0,
    hardCount: 0,
    badges: [],
    streak: 0,
    lastSolvedDate: null,
  };
}

module.exports = {
  BADGES,
  checkAndAwardBadges,
  updateStreakUTC,
  toUtcDayKey,
  createEmptyUserData,
};
