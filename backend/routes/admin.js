const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Problem = require('../models/Problem');
const Submission = require('../models/Submission');
const JudgeIssue = require('../models/JudgeIssue');
const { isDBConnected, isProdFallbackBlocked, getFallbackStore, saveFallbackStore } = require('../db');
const { protect, adminOnly } = require('./auth');
const { isValidObjectId } = require('../utils/sanitize');

// Every route under /api/admin requires authenticated admin role
router.use(protect, adminOnly);

router.get('/overview', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
    if (isDBConnected()) {
      const [usersCount, problemsCount, submissionsCount, openJudgeIssues] = await Promise.all([
        User.countDocuments(),
        Problem.countDocuments(),
        Submission.countDocuments(),
        JudgeIssue.countDocuments({ resolved: false }),
      ]);
      return res.json({
        mode: 'mongodb',
        usersCount,
        problemsCount,
        submissionsCount,
        openJudgeIssues,
        openMessageReports: 0,
      });
    }
    const store = getFallbackStore();
    return res.json({
      mode: 'dev_fallback',
      usersCount: (store.users || []).length,
      problemsCount: (store.problems || []).length,
      submissionsCount: (store.submissions || []).length,
      openJudgeIssues: (store.judgeIssues || []).filter((i) => !i.resolved).length,
      openMessageReports: (store.messageReports || []).filter((r) => r.status === 'open').length,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load admin overview' });
  }
});

router.get('/users', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    if (isDBConnected()) {
      const users = await User.find().select('-password').sort({ createdAt: -1 }).limit(200).lean();
      return res.json({ users });
    }
    const store = getFallbackStore();
    const users = (store.users || []).map(({ passwordHash, password, ...safe }) => safe);
    return res.json({ users });
  } catch (err) {
    res.status(500).json({ error: 'Failed to list users' });
  }
});

router.patch('/users/:userId/role', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    const { userId } = req.params;
    const { role } = req.body || {};
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Role must be "user" or "admin"' });
    }
    if (String(req.user.id) === String(userId)) {
      return res.status(400).json({ error: 'Administrators cannot modify their own role.' });
    }
    if (isDBConnected()) {
      if (!isValidObjectId(userId)) return res.status(404).json({ error: 'User not found' });
      const user = await User.findByIdAndUpdate(userId, { role }, { new: true }).select('-password');
      if (!user) return res.status(404).json({ error: 'User not found' });
      return res.json({ user });
    }
    const store = getFallbackStore();
    const user = (store.users || []).find((u) => String(u._id) === String(userId));
    if (!user) return res.status(404).json({ error: 'User not found' });
    user.role = role;
    saveFallbackStore();
    const { passwordHash, ...safe } = user;
    return res.json({ user: safe });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update role' });
  }
});

router.get('/judge-issues', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    if (isDBConnected()) {
      const issues = await JudgeIssue.find({}).sort({ lastReportedAt: -1 }).limit(200).lean();
      return res.json({ issues });
    }
    const store = getFallbackStore();
    const issues = [...(store.judgeIssues || [])].sort(
      (a, b) => new Date(b.lastReportedAt || 0) - new Date(a.lastReportedAt || 0)
    );
    return res.json({ issues });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load judge issues' });
  }
});

router.get('/message-reports', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    const store = getFallbackStore();
    return res.json({ reports: [...(store.messageReports || [])] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load message reports' });
  }
});

module.exports = router;
