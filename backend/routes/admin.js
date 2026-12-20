const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Problem = require('../models/Problem');
const Submission = require('../models/Submission');
const JudgeIssue = require('../models/JudgeIssue');
const { MessageReport, AuthAuditLog, Internship, Contest, AssessmentAttempt, SQLSubmission, QuizAttempt } = require('../models/PlatformModels');
const { isDBConnected, isProdFallbackBlocked, getFallbackStore, saveFallbackStore } = require('../db');
const { protect, adminOnly } = require('./auth');
const { isValidObjectId } = require('../utils/sanitize');
const { getProviderStatus, getQueueStatus, checkProviderHealth } = require('../services/executionService');
const { validateEnvironment } = require('../config/env');
const { ensureArray } = require('../repositories/store');

// Every route under /api/admin requires authenticated admin role
router.use(protect, adminOnly);

router.get('/overview', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
    const envStatus = validateEnvironment();
    const provider = getProviderStatus();
    const queue = getQueueStatus();

    if (isDBConnected()) {
      const [
        usersCount,
        problemsCount,
        submissionsCount,
        sqlSubmissionsCount,
        quizAttemptsCount,
        assessmentsCount,
        internshipsCount,
        contestsCount,
        openJudgeIssues,
        openMessageReports,
      ] = await Promise.all([
        User.countDocuments(),
        Problem.countDocuments(),
        Submission.countDocuments(),
        SQLSubmission.countDocuments(),
        QuizAttempt.countDocuments(),
        AssessmentAttempt.countDocuments(),
        Internship.countDocuments({ active: true }),
        Contest.countDocuments(),
        JudgeIssue.countDocuments({ resolved: false }),
        MessageReport.countDocuments({ status: 'open' }),
      ]);
      return res.json({
        mode: 'mongodb',
        usersCount,
        problemsCount,
        submissionsCount,
        sqlSubmissionsCount,
        quizAttemptsCount,
        assessmentsCount,
        internshipsCount,
        contestsCount,
        openJudgeIssues,
        openMessageReports,
        provider,
        queue,
        env: envStatus.configured,
      });
    }
    const store = getFallbackStore();
    return res.json({
      mode: 'dev_fallback',
      usersCount: (store.users || []).length,
      problemsCount: (store.problems || []).length,
      submissionsCount: (store.submissions || []).length,
      sqlSubmissionsCount: (store.sqlSubmissions || []).length,
      quizAttemptsCount: (store.quizAttempts || []).length,
      assessmentsCount: (store.assessmentAttempts || []).length,
      internshipsCount: (store.internships || []).length,
      contestsCount: (store.contests || []).length,
      openJudgeIssues: (store.judgeIssues || []).filter((i) => !i.resolved).length,
      openMessageReports: (store.messageReports || []).filter((r) => r.status === 'open').length,
      provider,
      queue,
      env: envStatus.configured,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load admin overview' });
  }
});

router.get('/health', async (req, res) => {
  const health = await checkProviderHealth();
  res.json({
    dbConnected: isDBConnected(),
    env: validateEnvironment(),
    judge: health,
    queue: getQueueStatus(),
    uptimeSeconds: Math.round(process.uptime()),
  });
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
      await AuthAuditLog.create({
        userId: String(req.user.id),
        email: req.user.email,
        action: 'admin_role_change',
        success: true,
        details: `Updated user ${userId} role to ${role}`,
      });
      return res.json({ user });
    }
    const store = getFallbackStore();
    const user = (store.users || []).find((u) => String(u._id) === String(userId));
    if (!user) return res.status(404).json({ error: 'User not found' });
    user.role = role;
    ensureArray(store, 'authAuditLogs').unshift({
      _id: 'aud_' + Date.now(),
      userId: String(req.user.id),
      email: req.user.email,
      action: 'admin_role_change',
      success: true,
      details: `Updated user ${userId} role to ${role}`,
      createdAt: new Date().toISOString(),
    });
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

router.patch('/judge-issues/:problemId/resolve', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    const pid = String(req.params.problemId);
    if (isDBConnected()) {
      const updated = await JudgeIssue.findOneAndUpdate(
        { problemId: pid },
        { resolved: true },
        { new: true }
      );
      if (!updated) return res.status(404).json({ error: 'Judge issue not found' });
      return res.json({ issue: updated });
    }
    const store = getFallbackStore();
    const item = ensureArray(store, 'judgeIssues').find((i) => String(i.problemId) === pid);
    if (!item) return res.status(404).json({ error: 'Judge issue not found' });
    item.resolved = true;
    saveFallbackStore();
    return res.json({ issue: item });
  } catch (err) {
    res.status(500).json({ error: 'Failed to resolve judge issue' });
  }
});

router.get('/message-reports', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    if (isDBConnected()) {
      const reports = await MessageReport.find({}).sort({ createdAt: -1 }).limit(200).lean();
      return res.json({ reports });
    }
    const store = getFallbackStore();
    return res.json({ reports: [...(store.messageReports || [])] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load message reports' });
  }
});

router.patch('/message-reports/:id', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    const { status, resolutionNote = '' } = req.body || {};
    if (!['open', 'resolved', 'dismissed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid report status' });
    }
    if (isDBConnected()) {
      if (!isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Report not found' });
      const updated = await MessageReport.findByIdAndUpdate(
        req.params.id,
        { status, resolutionNote: String(resolutionNote).slice(0, 400), resolvedBy: String(req.user.id) },
        { new: true }
      );
      if (!updated) return res.status(404).json({ error: 'Report not found' });
      return res.json({ report: updated });
    }
    const store = getFallbackStore();
    const report = ensureArray(store, 'messageReports').find((r) => String(r._id) === String(req.params.id));
    if (!report) return res.status(404).json({ error: 'Report not found' });
    report.status = status;
    report.resolutionNote = String(resolutionNote).slice(0, 400);
    report.resolvedBy = String(req.user.id);
    saveFallbackStore();
    return res.json({ report });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update report' });
  }
});

router.get('/audit-logs', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    if (isDBConnected()) {
      const logs = await AuthAuditLog.find({}).sort({ createdAt: -1 }).limit(150).lean();
      return res.json({ logs });
    }
    const store = getFallbackStore();
    return res.json({ logs: ensureArray(store, 'authAuditLogs').slice(0, 150) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load audit logs' });
  }
});

module.exports = router;
