const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const User = require('../models/User');
const Problem = require('../models/Problem');
const UserData = require('../models/UserData');
const Message = require('../models/Message');
const Submission = require('../models/Submission');
const { isDBConnected, isProdFallbackBlocked, getFallbackStore, saveFallbackStore } = require('../db');
const { protect, optionalProtect } = require('./auth');
const { getLanguageConfig } = require('../utils/languages');
const { isValidObjectId } = require('../utils/sanitize');
const { VERDICTS, JUDGED_STATUSES, UNAVAILABLE_METRIC } = require('../utils/judging');
const executionService = require('../services/executionService');

function formatUtcDayLabel(dateInput) {
  const d = new Date(dateInput);
  return d.toISOString().slice(0, 10);
}

// Execute Route — uses executionService (Piston/Judge0), never new Function()
// Rate limiting is applied once at mount level in index.js.
// Does NOT mark problems solved or imply correctness.
router.post('/execute', optionalProtect, async (req, res, next) => {
  try {
    const { code, language, stdin = '' } = req.body || {};
    if (!code || typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({ error: 'Code cannot be empty' });
    }
    if (Buffer.byteLength(code, 'utf8') > executionService.MAX_CODE_BYTES) {
      return res.status(413).json({ error: `Code too large (max ${executionService.MAX_CODE_BYTES / 1000}KB)` });
    }
    if (typeof language !== 'string' || !language.trim()) {
      return res.status(400).json({ error: 'Programming language is required' });
    }
    const langConfig = getLanguageConfig(language);
    if (!langConfig) return res.status(400).json({ error: `Unsupported language: ${language}` });

    if (typeof stdin !== 'string') {
      return res.status(400).json({ error: 'Input (stdin) must be a string' });
    }
    if (Buffer.byteLength(stdin, 'utf8') > executionService.MAX_STDIN_BYTES) {
      return res.status(413).json({
        error: `Input too large (max ${Math.round(executionService.MAX_STDIN_BYTES / 1024)}KB)`,
      });
    }

    let result;
    try {
      result = await executionService.runCode(code, langConfig.id, stdin);
    } catch (err) {
      return res.status(err.statusCode || 503).json({
        status: VERDICTS.INTERNAL_JUDGE_ERROR,
        judged: false,
        error: err.message || 'Execution service temporarily unavailable',
        runtime: UNAVAILABLE_METRIC,
        memory: UNAVAILABLE_METRIC,
      });
    }

    const httpStatus = result.status === VERDICTS.INTERNAL_JUDGE_ERROR ? 503 : 200;
    res.status(httpStatus).json({
      ...result,
      output: result.stdout || '',
      runtime: result.time || UNAVAILABLE_METRIC,
      memory: result.memory || UNAVAILABLE_METRIC,
      judged: false,
      notice: 'Execution alone does not verify correctness or mark a problem as solved.',
      language: langConfig.id,
      languageLabel: langConfig.label,
    });
  } catch (err) {
    next(err);
  }
});

// SECURITY: Direct client-supplied submission verdicts are disabled.
// Submissions must go through server-side judging at POST /execute/submit.
router.post('/submission', protect, (req, res) => {
  return res.status(403).json({
    error: 'Client-controlled submissions are disabled. Use POST /execute/submit for verified judging.',
  });
});

router.get('/submissions/me', protect, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
    const userId = req.user.id;
    if (isDBConnected()) {
      const subs = await Submission.find({ userId })
        .populate('problemId', 'title difficulty')
        .sort({ createdAt: -1 })
        .limit(20);
      return res.json(subs);
    }
    const store = getFallbackStore();
    const subs = [...(store.submissions || [])]
      .filter(s => s.userId === userId)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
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
    res.status(500).json({ error: 'Failed to load submissions' });
  }
});

// Submissions for a specific problem (current user)
router.get('/submissions/problem/:problemId', protect, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
    const { problemId } = req.params;
    const userId = req.user.id;
    if (isDBConnected()) {
      if (!isValidObjectId(problemId)) return res.json([]);
      const subs = await Submission.find({ userId, problemId })
        .sort({ createdAt: -1 })
        .limit(10);
      return res.json(subs);
    }
    const store = getFallbackStore();
    const subs = [...(store.submissions || [])]
      .filter(s => s.userId === userId && String(s.problemId?._id || s.problemId || '') === String(problemId))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 10);
    res.json(subs);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load problem submissions' });
  }
});

// Analytics
router.get('/analytics', protect, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
    const userId = req.user.id;
    let totalSolved = 0, easyCount = 0, mediumCount = 0, hardCount = 0, streak = 0;
    let dailyActivity = [];
    let languageBreakdown = [];
    let statusBreakdown = [];

    // Zero-filled trailing 14 UTC days shared between MongoDB and fallback mode
    const buildTrailingDays = () => {
      const map = {};
      for (let i = 13; i >= 0; i--) {
        const d = new Date();
        d.setUTCDate(d.getUTCDate() - i);
        map[formatUtcDayLabel(d)] = 0;
      }
      return map;
    };

    if (isDBConnected()) {
      const userData = await UserData.findOne({ userId });
      totalSolved = userData?.solvedProblems?.length || 0;
      easyCount = userData?.easyCount || 0;
      mediumCount = userData?.mediumCount || 0;
      hardCount = userData?.hardCount || 0;
      streak = userData?.streak || 0;

      const twoWeeksAgo = new Date();
      twoWeeksAgo.setUTCDate(twoWeeksAgo.getUTCDate() - 13);
      twoWeeksAgo.setUTCHours(0, 0, 0, 0);

      const daysMap = buildTrailingDays();
      const dailySubs = await Submission.aggregate([
        { $match: { userId, status: 'Accepted', createdAt: { $gte: twoWeeksAgo } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' } }, solved: { $sum: 1 } } },
      ]);
      for (const d of dailySubs) {
        if (daysMap[d._id] !== undefined) daysMap[d._id] = d.solved;
      }
      dailyActivity = Object.keys(daysMap).map((iso) => {
        const dt = new Date(`${iso}T00:00:00Z`);
        const label = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
        return { day: label, date: iso, solved: daysMap[iso] };
      });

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

      const userSubs = (store.submissions || []).filter(s => s.userId === userId);
      const daysMap = buildTrailingDays();
      userSubs.forEach(s => {
        if (s.status !== 'Accepted') return;
        const iso = formatUtcDayLabel(s.createdAt);
        if (daysMap[iso] !== undefined) daysMap[iso]++;
      });
      dailyActivity = Object.keys(daysMap).map((iso) => {
        const dt = new Date(`${iso}T00:00:00Z`);
        const label = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
        return { day: label, date: iso, solved: daysMap[iso] };
      });

      const langMap = {};
      const statusMap = {};
      userSubs.forEach(s => {
        const l = s.language || 'Unknown';
        langMap[l] = (langMap[l] || 0) + 1;
        const st = s.status || 'Submission Error';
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
    res.status(500).json({ error: 'Failed to compute analytics' });
  }
});

// Leaderboard — real users only, never padded with fabricated entries
router.get('/leaderboard', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
    let result = [];
    if (isDBConnected()) {
      const leaders = await UserData.aggregate([
        { $addFields: { solvedCount: { $size: { $ifNull: ['$solvedProblems', []] } } } },
        { $match: { solvedCount: { $gt: 0 } } },
        { $sort: { solvedCount: -1, streak: -1 } },
        { $limit: 50 },
      ]);
      const userIds = leaders.map((l) => l.userId).filter((id) => isValidObjectId(String(id)));
      const users = await User.find({ _id: { $in: userIds } }).select('username').lean();
      const userMap = new Map(users.map((u) => [String(u._id), u.username]));
      result = leaders.map((l, i) => ({
        rank: i + 1,
        username: userMap.get(String(l.userId)) || `Coder #${i + 1}`,
        solved: l.solvedCount,
        streak: l.streak || 0,
      }));
      return res.json(result);
    }

    const store = getFallbackStore();
    const userMap = new Map((store.users || []).map((usr) => [String(usr._id), usr.username]));
    const storeLeaders = Object.values(store.userData || {})
      .filter((u) => (u.solvedProblems?.length || 0) > 0)
      .sort((a, b) => {
        const diff = (b.solvedProblems?.length || 0) - (a.solvedProblems?.length || 0);
        return diff !== 0 ? diff : (b.streak || 0) - (a.streak || 0);
      })
      .slice(0, 50);

    result = storeLeaders.map((u, i) => ({
      rank: i + 1,
      username: userMap.get(String(u.userId)) || `Coder #${i + 1}`,
      solved: u.solvedProblems?.length || 0,
      streak: u.streak || 0,
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load leaderboard' });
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
      _id: 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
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
    res.status(500).json({ message: 'Failed to send message' });
  }
});

// Edit own discussion message (or admin moderation)
router.patch('/message/:messageId', protect, async (req, res) => {
  try {
    const { messageId } = req.params;
    const { text } = req.body || {};
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ message: 'Message cannot be empty' });
    }
    if (text.length > 2000) {
      return res.status(400).json({ message: 'Message too long (max 2000 chars)' });
    }
    const cleanText = text.trim();
    const userId = req.user.id;
    const isOwner = (msg) => String(msg.userId) === String(userId);

    if (isDBConnected()) {
      if (!mongoose.Types.ObjectId.isValid(messageId)) {
        return res.status(404).json({ message: 'Message not found' });
      }
      const message = await Message.findById(messageId);
      if (!message) return res.status(404).json({ message: 'Message not found' });
      if (!isOwner(message) && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'You can only edit your own messages' });
      }
      message.text = cleanText;
      await message.save();
      return res.json(message);
    }

    const store = getFallbackStore();
    const msg = (store.messages || []).find(m => m._id === messageId);
    if (!msg) return res.status(404).json({ message: 'Message not found' });
    if (!isOwner(msg) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only edit your own messages' });
    }
    msg.text = cleanText;
    msg.updatedAt = new Date().toISOString();
    saveFallbackStore();
    res.json(msg);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update message' });
  }
});

// Report an abusive or spam discussion message for admin moderation
router.post('/message/:messageId/report', protect, async (req, res) => {
  try {
    const { messageId } = req.params;
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 400) : 'reported_by_user';
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ message: 'Database unavailable' });
    }
    if (isDBConnected()) {
      const { MessageReport } = require('../models/PlatformModels');
      const created = await MessageReport.create({
        messageId: String(messageId),
        reportedBy: String(req.user.id),
        reason: reason || 'reported_by_user',
        status: 'open',
      });
      return res.status(201).json({ success: true, reportId: created._id });
    }
    const store = getFallbackStore();
    if (!Array.isArray(store.messageReports)) store.messageReports = [];
    const report = {
      _id: 'rep_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      messageId: String(messageId),
      reporterId: String(req.user.id),
      reportedBy: String(req.user.id),
      reason: reason || 'reported_by_user',
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    store.messageReports.push(report);
    saveFallbackStore();
    res.status(201).json({ success: true, reportId: report._id });
  } catch (err) {
    res.status(500).json({ message: 'Failed to report message' });
  }
});

router.get('/message/:problemId', async (req, res) => {
  try {
    const { problemId } = req.params;
    if (isDBConnected() && mongoose.Types.ObjectId.isValid(problemId)) {
      const messages = await Message.find({ problemId }).sort({ createdAt: 1 }).limit(200);
      return res.json(messages);
    }
    const store = getFallbackStore();
    const messages = (store.messages || [])
      .filter(m => m.problemId?.toString() === problemId.toString())
      .slice(-200);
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
