const express = require('express');
const router = express.Router();
const Problem = require('../models/Problem');
const UserData = require('../models/UserData');
const MistakePattern = require('../models/MistakePattern');
const { isDBConnected, isProdFallbackBlocked, getFallbackStore, saveFallbackStore } = require('../db');
const { protect } = require('./auth');
const { sanitizeProblem } = require('../utils/sanitize');
const { BADGES, checkAndAwardBadges, createEmptyUserData } = require('../utils/badges');

// Bookmark toggle
router.post('/bookmark/:problemId', protect, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
    const userId = req.user.id;
    const { problemId } = req.params;

    if (isDBConnected()) {
      let userData = await UserData.findOne({ userId });
      if (!userData) userData = new UserData({ userId });
      const idx = userData.bookmarks.map((b) => String(b)).indexOf(String(problemId));
      if (idx === -1) userData.bookmarks.push(problemId);
      else userData.bookmarks.splice(idx, 1);
      const newBadges = checkAndAwardBadges(userData);
      if (newBadges.length) userData.badges.push(...newBadges);
      await userData.save();
      return res.json({ bookmarks: userData.bookmarks, newBadges });
    }

    const store = getFallbackStore();
    if (!store.userData[userId]) {
      store.userData[userId] = createEmptyUserData(userId);
    }
    const uData = store.userData[userId];
    const bIndex = uData.bookmarks.map((b) => String(b)).indexOf(String(problemId));
    if (bIndex === -1) uData.bookmarks.push(problemId);
    else uData.bookmarks.splice(bIndex, 1);
    const newBadges = checkAndAwardBadges(uData);
    if (newBadges.length) uData.badges.push(...newBadges);
    saveFallbackStore();
    res.json({ bookmarks: uData.bookmarks, newBadges });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/bookmarks', protect, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
    const userId = req.user.id;
    if (isDBConnected()) {
      const userData = await UserData.findOne({ userId }).populate({
        path: 'bookmarks',
        select: '-solution -solutions -hiddenTestCases -referenceSolution',
      });
      return res.json((userData?.bookmarks || []).filter(Boolean).map(sanitizeProblem));
    }
    const store = getFallbackStore();
    const uData = store.userData[userId];
    if (!uData || !uData.bookmarks) return res.json([]);
    const populated = uData.bookmarks
      .map((bId) => store.problems.find((p) => p._id.toString() === bId.toString()))
      .filter(Boolean)
      .map(sanitizeProblem);
    res.json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Notes
router.post('/note/:problemId', protect, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
    const userId = req.user.id;
    const { problemId } = req.params;
    const { note } = req.body;
    if (typeof note !== 'string') {
      return res.status(400).json({ error: 'Note must be a string' });
    }
    if (note.length > 10000) {
      return res.status(400).json({ error: 'Note too long (max 10,000 chars)' });
    }

    if (isDBConnected()) {
      let userData = await UserData.findOne({ userId });
      if (!userData) userData = new UserData({ userId });
      const existing = userData.notes.find((n) => n.problemId?.toString() === problemId);
      if (existing) {
        existing.note = note;
        existing.updatedAt = new Date();
      } else {
        userData.notes.push({ problemId, note });
      }
      await userData.save();
      return res.json({ success: true });
    }

    const store = getFallbackStore();
    if (!store.userData[userId]) {
      store.userData[userId] = createEmptyUserData(userId);
    }
    const uData = store.userData[userId];
    const existing = uData.notes.find((n) => n.problemId.toString() === problemId.toString());
    if (existing) {
      existing.note = note;
      existing.updatedAt = new Date().toISOString();
    } else {
      uData.notes.push({ problemId, note, updatedAt: new Date().toISOString() });
    }
    saveFallbackStore();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/note/:problemId', protect, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
    const userId = req.user.id;
    const { problemId } = req.params;
    if (isDBConnected()) {
      const userData = await UserData.findOne({ userId });
      const note = userData?.notes.find((n) => n.problemId?.toString() === problemId);
      return res.json({ note: note?.note || '' });
    }
    const store = getFallbackStore();
    const uData = store.userData[userId];
    const note = uData?.notes?.find((n) => n.problemId.toString() === problemId.toString());
    res.json({ note: note?.note || '' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// SECURITY: Direct client-triggered solve marking is disabled.
// Problems can only be marked solved through verified judge execution (POST /execute/submit).
router.post('/solve/:problemId', protect, (req, res) => {
  return res.status(403).json({
    error: 'Direct solve marking is disabled. Submit your code through POST /execute/submit for verified judging.',
  });
});

router.get('/badges', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    let earnedBadges = [];
    if (isDBConnected()) {
      const userData = await UserData.findOne({ userId });
      earnedBadges = userData?.badges || [];
    } else {
      const store = getFallbackStore();
      earnedBadges = store.userData[userId]?.badges || [];
    }
    res.json({ badges: earnedBadges, allBadges: BADGES });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/stats', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    if (isDBConnected()) {
      const userData = await UserData.findOne({ userId });
      return res.json({
        solved: userData?.solvedProblems?.length || 0,
        solvedProblems: (userData?.solvedProblems || []).map(id => id.toString()),
        streak: userData?.streak || 0,
        badges: userData?.badges || [],
        bookmarks: userData?.bookmarks?.length || 0,
        easyCount: userData?.easyCount || 0,
        mediumCount: userData?.mediumCount || 0,
        hardCount: userData?.hardCount || 0,
      });
    }
    const store = getFallbackStore();
    const uData = store.userData[userId] || {};
    res.json({
      solved: uData.solvedProblems?.length || 0,
      solvedProblems: (uData.solvedProblems || []).map(id => id.toString()),
      streak: uData.streak || 0,
      badges: uData.badges || [],
      bookmarks: uData.bookmarks?.length || 0,
      easyCount: uData.easyCount || 0,
      mediumCount: uData.mediumCount || 0,
      hardCount: uData.hardCount || 0,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Mistake Patterns ──────────────────────────────────────────────────────────
// GET /user/mistakes — returns saved patterns sorted by count desc
router.get('/mistakes', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    if (isDBConnected()) {
      const patterns = await MistakePattern
        .find({ userId })
        .sort({ count: -1, lastSeen: -1 })
        .limit(10)
        .lean();
      return res.json({ patterns });
    }
    // Fallback: nothing persisted in memory across restarts — return empty
    res.json({ patterns: [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
