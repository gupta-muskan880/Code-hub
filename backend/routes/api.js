const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const User = require('../models/User');
const Problem = require('../models/Problem');
const UserData = require('../models/UserData');
const Message = require('../models/Message');
const Submission = require('../models/Submission');
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { protect, optionalProtect } = require('./auth');
const { executeLimiter } = require('../middleware/rateLimiter');

// Execute Route — uses executionService (Piston/Judge0), never new Function()
router.post('/execute', executeLimiter, optionalProtect, async (req, res, next) => {
  try {
    const { code, language = 'JavaScript', stdin = '' } = req.body;
    if (!code || !code.trim()) return res.status(400).json({ error: 'Code cannot be empty' });
    if (code.length > 50000) return res.status(413).json({ error: 'Code too large (max 50KB)' });
    const validLanguages = ['JavaScript', 'Python', 'C++', 'Java'];
    if (!validLanguages.includes(language)) return res.status(400).json({ error: 'Unsupported language' });

    const { runCode } = require('../services/executionService');
    const result = await runCode(code, language, stdin);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Submissions
router.post('/submission', protect, async (req, res) => {
  try {
    const { problemId, code, language, status, runtime, memory } = req.body;
    if (isDBConnected()) {
      const sub = await Submission.create({ userId: req.user.id, problemId, code, language, status, runtime, memory });
      return res.status(201).json(sub);
    }
    const store = getFallbackStore();
    const prob = store.problems.find(p => p._id.toString() === problemId.toString());
    const newSub = {
      _id: 'sub_' + Date.now(),
      userId: req.user.id,
      problemId,
      problemTitle: prob?.title || 'Problem',
      difficulty: prob?.difficulty || 'Medium',
      code,
      language,
      status: status || 'Accepted',
      runtime: runtime || '45ms',
      memory: memory || '12.8MB',
      createdAt: new Date().toISOString()
    };
    store.submissions.unshift(newSub);
    saveFallbackStore();
    res.status(201).json(newSub);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/submissions/me', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    if (isDBConnected()) {
      const subs = await Submission.find({ userId })
        .populate('problemId', 'title difficulty')
        .sort({ createdAt: -1 })
        .limit(20);
      return res.json(subs);
    }
    const store = getFallbackStore();
    const subs = store.submissions
      .filter(s => s.userId === userId)
      .slice(0, 20)
      .map(s => {
        const prob = store.problems.find(p => p._id.toString() === (s.problemId?._id || s.problemId || '').toString());
        return {
          ...s,
          problemId: prob ? { _id: prob._id, title: prob.title, difficulty: prob.difficulty } : { title: s.problemTitle || 'DSA Problem', difficulty: s.difficulty || 'Easy' }
        };
      });
    res.json(subs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Submissions for a specific problem (current user)
router.get('/submissions/problem/:problemId', protect, async (req, res) => {
  try {
    const { problemId } = req.params;
    const userId = req.user.id;
    if (isDBConnected()) {
      const subs = await Submission.find({ userId, problemId })
        .sort({ createdAt: -1 })
        .limit(10);
      return res.json(subs);
    }
    const store = getFallbackStore();
    const subs = (store.submissions || [])
      .filter(s => s.userId === userId && s.problemId?.toString() === problemId)
      .slice(0, 10);
    res.json(subs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Analytics
router.get('/analytics', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    let totalSolved = 0, easyCount = 0, mediumCount = 0, hardCount = 0, streak = 0;
    let dailyActivity = [];
    let languageBreakdown = [];
    let statusBreakdown = [];

    if (isDBConnected()) {
      const userData = await UserData.findOne({ userId });
      totalSolved = userData?.solvedProblems?.length || 0;
      easyCount = userData?.easyCount || 0;
      mediumCount = userData?.mediumCount || 0;
      hardCount = userData?.hardCount || 0;
      streak = userData?.streak || 0;

      const twoWeeksAgo = new Date(); twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
      const dailySubs = await Submission.aggregate([
        { $match: { userId, createdAt: { $gte: twoWeeksAgo } } },
        { $group: { _id: { $dateToString: { format: '%b %d', date: '$createdAt' } }, solved: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]);
      dailyActivity = dailySubs.map(d => ({ day: d._id, solved: d.solved }));

      const langAgg = await Submission.aggregate([
        { $match: { userId } },
        { $group: { _id: '$language', value: { $sum: 1 } } }
      ]);
      languageBreakdown = langAgg.map(l => ({ name: l._id || 'Unknown', value: l.value }));

      const statusAgg = await Submission.aggregate([
        { $match: { userId } },
        { $group: { _id: '$status', value: { $sum: 1 } } }
      ]);
      statusBreakdown = statusAgg.map(s => ({ name: s._id || 'Unknown', value: s.value }));
    } else {
      const store = getFallbackStore();
      const uData = store.userData[userId] || {};
      totalSolved = uData.solvedProblems?.length || 0;
      easyCount = uData.easyCount || 0;
      mediumCount = uData.mediumCount || 0;
      hardCount = uData.hardCount || 0;
      streak = uData.streak || 0;

      const userSubs = store.submissions.filter(s => s.userId === userId);
      const daysMap = {};
      for (let i = 13; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const dayStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        daysMap[dayStr] = 0;
      }
      userSubs.forEach(s => {
        const dayStr = new Date(s.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (daysMap[dayStr] !== undefined) daysMap[dayStr]++;
      });
      dailyActivity = Object.keys(daysMap).map(k => ({ day: k, solved: daysMap[k] }));

      const langMap = {};
      const statusMap = {};
      userSubs.forEach(s => {
        const l = s.language || 'JavaScript';
        langMap[l] = (langMap[l] || 0) + 1;
        const st = s.status || 'Accepted';
        statusMap[st] = (statusMap[st] || 0) + 1;
      });
      languageBreakdown = Object.keys(langMap).map(k => ({ name: k, value: langMap[k] }));
      statusBreakdown = Object.keys(statusMap).map(k => ({ name: k, value: statusMap[k] }));
    }

    // ── Leaderboard rank: count users with MORE solved problems than this user ──
    let leaderboardRank = null;
    if (isDBConnected()) {
      try {
        const usersAhead = await UserData.countDocuments({
          'solvedProblems.0': { $exists: true },  // at least 1 solved
          $expr: { $gt: [{ $size: '$solvedProblems' }, totalSolved] },
        });
        // Rank = users ahead + 1. Only assign a rank if user has at least 1 solved problem.
        if (totalSolved > 0) leaderboardRank = usersAhead + 1;
      } catch (rankErr) {
        console.warn('Rank computation error:', rankErr.message);
      }
    } else {
      // Fallback store: count entries with more solved problems
      const store = getFallbackStore();
      const allUserData = Object.values(store.userData || {});
      const ahead = allUserData.filter(u => (u.solvedProblems?.length || 0) > totalSolved).length;
      if (totalSolved > 0) leaderboardRank = ahead + 1;
    }

    // ── Acceptance rate: Accepted / all judged submissions (excludes infra errors) ──
    const JUDGED_STATUSES = ['Accepted', 'Wrong Answer', 'Time Limit Exceeded', 'Memory Limit Exceeded', 'Runtime Error', 'Compilation Error'];
    let acceptedCount = 0;
    let judgedCount = 0;
    if (isDBConnected()) {
      try {
        const [accepted, judged] = await Promise.all([
          Submission.countDocuments({ userId, status: 'Accepted' }),
          Submission.countDocuments({ userId, status: { $in: JUDGED_STATUSES } }),
        ]);
        acceptedCount = accepted;
        judgedCount = judged;
      } catch (rateErr) {
        console.warn('Acceptance rate computation error:', rateErr.message);
      }
    } else {
      const store = getFallbackStore();
      const userSubs = (store.submissions || []).filter(s => s.userId === userId);
      acceptedCount = userSubs.filter(s => s.status === 'Accepted').length;
      judgedCount   = userSubs.filter(s => JUDGED_STATUSES.includes(s.status)).length;
    }
    const accuracyRate = judgedCount > 0
      ? `${Math.round((acceptedCount / judgedCount) * 100)}%`
      : '—';

    res.json({
      totalSolved,
      easyCount,
      mediumCount,
      hardCount,
      streak,
      accuracyRate,
      leaderboardRank,
      dailyActivity,
      languageBreakdown,
      statusBreakdown,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Leaderboard
router.get('/leaderboard', async (req, res) => {
  try {
    let result = [];
    if (isDBConnected()) {
      const leaders = await UserData.find().sort({ 'solvedProblems.length': -1 }).limit(10).lean();
      const userIds = leaders.map(l => l.userId);
      const users = await User.find({ _id: { $in: userIds } }).select('username email');
      result = leaders.map((l, i) => {
        const user = users.find(u => u._id.toString() === l.userId);
        return {
          rank: i + 1,
          username: user?.username || 'Coder #' + (i + 1),
          solved: l.solvedProblems?.length || 0,
          streak: l.streak || 0
        };
      });
    }

    if (result.length === 0) {
      const store = getFallbackStore();
      const storeLeaders = Object.values(store.userData || {})
        .sort((a, b) => (b.solvedProblems?.length || 0) - (a.solvedProblems?.length || 0));

      const defaultCoders = [
        { rank: 1, username: 'AlexDev', solved: 48, streak: 12 },
        { rank: 2, username: 'Siddharth', solved: 39, streak: 9 },
        { rank: 3, username: 'PriyaSharma', solved: 34, streak: 8 },
        { rank: 4, username: 'Rohan_K', solved: 29, streak: 6 },
        { rank: 5, username: 'NehaGupta', solved: 24, streak: 5 },
      ];

      result = storeLeaders.map((u, i) => {
        const userObj = store.users.find(usr => usr._id === u.userId);
        return {
          rank: i + 1,
          username: userObj?.username || 'Coder ' + (i + 1),
          solved: u.solvedProblems?.length || 0,
          streak: u.streak || 0
        };
      });

      if (result.length < 5) {
        result = [...result, ...defaultCoders.slice(result.length)].map((c, idx) => ({ ...c, rank: idx + 1 }));
      }
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Messages (Discussion)
// SECURITY: identity is derived from the verified JWT only — any client-supplied
// userId/username is ignored. Creation and deletion require authentication and
// enforce resource ownership.
router.post('/message', protect, async (req, res) => {
  try {
    const { problemId, text } = req.body;
    if (!text?.trim()) return res.status(400).json({ message: 'Message cannot be empty' });
    if (!problemId) return res.status(400).json({ message: 'problemId is required' });
    if (text.length > 2000) return res.status(400).json({ message: 'Message too long (max 2000 chars)' });

    const userId = req.user.id;                       // never trust body userId
    const username = req.user.username || 'Member';   // never trust body username

    if (isDBConnected()) {
      const message = await Message.create({ userId, username, problemId, text: text.trim() });
      return res.status(201).json(message);
    }
    const store = getFallbackStore();
    const newMsg = {
      _id: 'msg_' + Date.now(),
      userId,
      username,
      problemId,
      text: text.trim(),
      likes: 0,
      createdAt: new Date().toISOString()
    };
    store.messages.push(newMsg);
    saveFallbackStore();
    res.status(201).json(newMsg);
  } catch (err) {
    res.status(500).json({ message: 'Failed to send message', error: err.message });
  }
});

router.get('/message/:problemId', async (req, res) => {
  try {
    const { problemId } = req.params;
    if (isDBConnected() && mongoose.Types.ObjectId.isValid(problemId)) {
      const messages = await Message.find({ problemId }).sort({ createdAt: 1 });
      return res.json(messages);
    }
    const store = getFallbackStore();
    const messages = (store.messages || []).filter(m => m.problemId?.toString() === problemId.toString());
    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch messages' });
  }
});

router.delete('/message/:messageId', protect, async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;
    const isOwner = (msg) => String(msg.userId) === String(userId);

    if (isDBConnected()) {
      if (!mongoose.Types.ObjectId.isValid(messageId)) {
        return res.status(404).json({ message: 'Message not found' });
      }
      const message = await Message.findById(messageId);
      if (!message) return res.status(404).json({ message: 'Message not found' });
      if (!isOwner(message) && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'You can only delete your own messages' });
      }
      await Message.findByIdAndDelete(messageId);
      return res.json({ success: true });
    }
    const store = getFallbackStore();
    const msg = (store.messages || []).find(m => m._id === messageId);
    if (!msg) return res.status(404).json({ message: 'Message not found' });
    if (!isOwner(msg) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only delete your own messages' });
    }
    store.messages = (store.messages || []).filter(m => m._id !== messageId);
    saveFallbackStore();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete message' });
  }
});

module.exports = router;
