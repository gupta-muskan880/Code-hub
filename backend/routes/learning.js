const express = require('express');
const router = express.Router();
const Submission = require('../models/Submission');
const UserData = require('../models/UserData');
const { MistakeRecord, RevisionItem, StudyPlan } = require('../models/Learning');
const { isDBConnected, isProdFallbackBlocked, getFallbackStore, saveFallbackStore } = require('../db');
const { protect } = require('./auth');
const { JUDGED_STATUSES } = require('../utils/judging');
const {
  REVISION_INTERVALS,
  computeNextRevision,
  classifySubmissionMistake,
  generateDeterministicPlan,
  computeReadinessSummary,
} = require('../services/learningService');

router.use(protect);

// ── Mistake Intelligence ─────────────────────────────────────────────────────

router.get('/mistakes', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    const userId = String(req.user.id);
    if (isDBConnected()) {
      const records = await MistakeRecord.find({ userId }).sort({ createdAt: -1 }).limit(100).lean();
      return res.json({ records });
    }
    const store = getFallbackStore();
    const records = (store.mistakeRecords || [])
      .filter((r) => String(r.userId) === userId)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return res.json({ records });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load mistake records' });
  }
});

router.post('/mistakes/scan', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    const userId = String(req.user.id);

    let failedSubs = [];
    if (isDBConnected()) {
      failedSubs = await Submission.find({
        userId,
        status: { $in: JUDGED_STATUSES.filter((s) => s !== 'Accepted') },
      })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();

      const existing = await MistakeRecord.find({ userId }).select('submissionId').lean();
      const seen = new Set(existing.map((e) => String(e.submissionId)));
      const created = [];
      for (const sub of failedSubs) {
        if (seen.has(String(sub._id))) continue;
        const entry = classifySubmissionMistake(sub);
        if (!entry) continue;
        const doc = await MistakeRecord.create({ userId, ...entry });
        created.push(doc);
        seen.add(String(sub._id));
      }
      return res.json({ createdCount: created.length, records: created });
    }

    const store = getFallbackStore();
    if (!Array.isArray(store.mistakeRecords)) store.mistakeRecords = [];
    failedSubs = (store.submissions || []).filter(
      (s) => String(s.userId) === userId && s.status !== 'Accepted' && JUDGED_STATUSES.includes(s.status)
    );
    const seen = new Set(
      store.mistakeRecords.filter((r) => String(r.userId) === userId).map((r) => String(r.submissionId))
    );
    const created = [];
    for (const sub of failedSubs) {
      if (seen.has(String(sub._id))) continue;
      const entry = classifySubmissionMistake(sub);
      if (!entry) continue;
      const rec = {
        _id: 'mst_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        userId,
        ...entry,
        createdAt: new Date().toISOString(),
      };
      store.mistakeRecords.unshift(rec);
      created.push(rec);
      seen.add(String(sub._id));
    }
    if (created.length > 0) saveFallbackStore();
    return res.json({ createdCount: created.length, records: created });
  } catch (err) {
    res.status(500).json({ error: 'Failed to scan submissions for mistakes' });
  }
});

router.patch('/mistakes/:id', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    const { reviewStatus } = req.body || {};
    if (!['open', 'reviewed', 'disputed'].includes(reviewStatus)) {
      return res.status(400).json({ error: 'Invalid reviewStatus' });
    }
    const userId = String(req.user.id);
    if (isDBConnected()) {
      const updated = await MistakeRecord.findOneAndUpdate(
        { _id: req.params.id, userId },
        { reviewStatus },
        { new: true }
      );
      if (!updated) return res.status(404).json({ error: 'Mistake record not found' });
      return res.json({ record: updated });
    }
    const store = getFallbackStore();
    const rec = (store.mistakeRecords || []).find(
      (r) => String(r._id) === String(req.params.id) && String(r.userId) === userId
    );
    if (!rec) return res.status(404).json({ error: 'Mistake record not found' });
    rec.reviewStatus = reviewStatus;
    saveFallbackStore();
    return res.json({ record: rec });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update mistake record' });
  }
});

router.delete('/mistakes/:id', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    const userId = String(req.user.id);
    if (isDBConnected()) {
      const deleted = await MistakeRecord.findOneAndDelete({ _id: req.params.id, userId });
      if (!deleted) return res.status(404).json({ error: 'Mistake record not found' });
      return res.json({ success: true });
    }
    const store = getFallbackStore();
    const before = (store.mistakeRecords || []).length;
    store.mistakeRecords = (store.mistakeRecords || []).filter(
      (r) => !(String(r._id) === String(req.params.id) && String(r.userId) === userId)
    );
    if (store.mistakeRecords.length === before) {
      return res.status(404).json({ error: 'Mistake record not found' });
    }
    saveFallbackStore();
    return res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete mistake record' });
  }
});

// ── Smart Revision Center (Spaced Repetition: 1, 3, 7, 15, 30 days) ──────────

router.get('/revisions', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    const userId = String(req.user.id);
    let items = [];
    if (isDBConnected()) {
      items = await RevisionItem.find({ userId }).sort({ dueAt: 1 }).lean();
    } else {
      const store = getFallbackStore();
      items = [...(store.revisionItems || [])]
        .filter((i) => String(i.userId) === userId)
        .sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt));
    }

    const now = Date.now();
    const todayEnd = new Date();
    todayEnd.setUTCHours(23, 59, 59, 999);
    const todayEndMs = todayEnd.getTime();

    return res.json({
      intervals: REVISION_INTERVALS,
      items,
      dueToday: items.filter((i) => new Date(i.dueAt).getTime() <= todayEndMs && new Date(i.dueAt).getTime() >= now - 86400000),
      overdue: items.filter((i) => new Date(i.dueAt).getTime() < now - 86400000),
      upcoming: items.filter((i) => new Date(i.dueAt).getTime() > todayEndMs),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load revision queue' });
  }
});

router.post('/revisions', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    const { sourceType = 'dsa', referenceId, title, topic = 'General' } = req.body || {};
    if (!referenceId || !title || typeof title !== 'string') {
      return res.status(400).json({ error: 'referenceId and title are required' });
    }
    const allowedSources = ['dsa', 'sql', 'cs', 'aptitude', 'mistake'];
    if (!allowedSources.includes(sourceType)) {
      return res.status(400).json({ error: 'Invalid sourceType' });
    }
    const userId = String(req.user.id);
    const dueAt = new Date();
    dueAt.setUTCHours(0, 0, 0, 0);

    if (isDBConnected()) {
      const existing = await RevisionItem.findOne({ userId, sourceType, referenceId: String(referenceId) });
      if (existing) return res.status(409).json({ error: 'Revision item already exists', item: existing });
      const item = await RevisionItem.create({
        userId,
        sourceType,
        referenceId: String(referenceId),
        title: title.trim().slice(0, 200),
        topic: String(topic).trim().slice(0, 80),
        intervalIndex: 0,
        intervalDays: REVISION_INTERVALS[0],
        dueAt,
      });
      return res.status(201).json({ item });
    }

    const store = getFallbackStore();
    if (!Array.isArray(store.revisionItems)) store.revisionItems = [];
    const existing = store.revisionItems.find(
      (i) => String(i.userId) === userId && i.sourceType === sourceType && String(i.referenceId) === String(referenceId)
    );
    if (existing) return res.status(409).json({ error: 'Revision item already exists', item: existing });
    const item = {
      _id: 'rev_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      userId,
      sourceType,
      referenceId: String(referenceId),
      title: title.trim().slice(0, 200),
      topic: String(topic).trim().slice(0, 80),
      intervalIndex: 0,
      intervalDays: REVISION_INTERVALS[0],
      dueAt: dueAt.toISOString(),
      lastReviewedAt: null,
      lastRating: '',
      reviewCount: 0,
      mastery: 0,
      createdAt: new Date().toISOString(),
    };
    store.revisionItems.push(item);
    saveFallbackStore();
    return res.status(201).json({ item });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create revision item' });
  }
});

router.post('/revisions/:id/review', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    const { rating } = req.body || {};
    if (!['again', 'hard', 'good', 'easy'].includes(rating)) {
      return res.status(400).json({ error: 'Rating must be again, hard, good, or easy' });
    }
    const userId = String(req.user.id);
    const now = new Date();

    if (isDBConnected()) {
      const item = await RevisionItem.findOne({ _id: req.params.id, userId });
      if (!item) return res.status(404).json({ error: 'Revision item not found' });
      const next = computeNextRevision(item.intervalIndex, rating, now);
      item.intervalIndex = next.intervalIndex;
      item.intervalDays = next.intervalDays;
      item.dueAt = next.dueAt;
      item.lastReviewedAt = now;
      item.lastRating = rating;
      item.reviewCount = (item.reviewCount || 0) + 1;
      item.mastery = next.mastery;
      await item.save();
      return res.json({ item });
    }

    const store = getFallbackStore();
    const item = (store.revisionItems || []).find(
      (i) => String(i._id) === String(req.params.id) && String(i.userId) === userId
    );
    if (!item) return res.status(404).json({ error: 'Revision item not found' });
    const next = computeNextRevision(item.intervalIndex, rating, now);
    item.intervalIndex = next.intervalIndex;
    item.intervalDays = next.intervalDays;
    item.dueAt = next.dueAt.toISOString();
    item.lastReviewedAt = now.toISOString();
    item.lastRating = rating;
    item.reviewCount = (item.reviewCount || 0) + 1;
    item.mastery = next.mastery;
    saveFallbackStore();
    return res.json({ item });
  } catch (err) {
    res.status(500).json({ error: 'Failed to record revision review' });
  }
});

// ── Personalized Study Planner (deterministic, preserves locked/done tasks) ──

router.get('/study-plan', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    const userId = String(req.user.id);
    if (isDBConnected()) {
      const plan = await StudyPlan.findOne({ userId }).lean();
      return res.json({ plan: plan || null });
    }
    const store = getFallbackStore();
    const plan = (store.studyPlans || []).find((p) => String(p.userId) === userId) || null;
    return res.json({ plan });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load study plan' });
  }
});

router.post('/study-plan/generate', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    const userId = String(req.user.id);
    const {
      targetRole = 'Software Engineer',
      skillLevel = 'intermediate',
      deadline = '',
      dailyMinutes = 90,
      preferredLanguage = 'javascript',
      weakTopics = [],
    } = req.body || {};

    if (!['beginner', 'intermediate', 'advanced'].includes(skillLevel)) {
      return res.status(400).json({ error: 'Invalid skillLevel' });
    }

    if (isDBConnected()) {
      const existing = await StudyPlan.findOne({ userId });
      const tasks = generateDeterministicPlan(
        { dailyMinutes, weakTopics },
        existing?.tasks || []
      );
      const plan = await StudyPlan.findOneAndUpdate(
        { userId },
        {
          targetRole: String(targetRole).slice(0, 120),
          skillLevel,
          deadline: String(deadline).slice(0, 40),
          dailyMinutes: Math.max(15, Math.min(480, Number(dailyMinutes) || 90)),
          preferredLanguage: String(preferredLanguage).slice(0, 20),
          weakTopics: Array.isArray(weakTopics) ? weakTopics.map((t) => String(t).slice(0, 60)).slice(0, 8) : [],
          tasks,
          generatedBy: 'deterministic',
        },
        { upsert: true, new: true }
      );
      return res.json({ plan });
    }

    const store = getFallbackStore();
    if (!Array.isArray(store.studyPlans)) store.studyPlans = [];
    let plan = store.studyPlans.find((p) => String(p.userId) === userId);
    const tasks = generateDeterministicPlan(
      { dailyMinutes, weakTopics },
      plan?.tasks || []
    );
    if (plan) {
      plan.targetRole = String(targetRole).slice(0, 120);
      plan.skillLevel = skillLevel;
      plan.deadline = String(deadline).slice(0, 40);
      plan.dailyMinutes = Math.max(15, Math.min(480, Number(dailyMinutes) || 90));
      plan.preferredLanguage = String(preferredLanguage).slice(0, 20);
      plan.weakTopics = Array.isArray(weakTopics) ? weakTopics.map((t) => String(t).slice(0, 60)).slice(0, 8) : [];
      plan.tasks = tasks;
      plan.generatedBy = 'deterministic';
      plan.updatedAt = new Date().toISOString();
    } else {
      plan = {
        _id: 'plan_' + Date.now(),
        userId,
        targetRole: String(targetRole).slice(0, 120),
        skillLevel,
        deadline: String(deadline).slice(0, 40),
        dailyMinutes: Math.max(15, Math.min(480, Number(dailyMinutes) || 90)),
        preferredLanguage: String(preferredLanguage).slice(0, 20),
        weakTopics: Array.isArray(weakTopics) ? weakTopics.map((t) => String(t).slice(0, 60)).slice(0, 8) : [],
        tasks,
        generatedBy: 'deterministic',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      store.studyPlans.push(plan);
    }
    saveFallbackStore();
    return res.json({ plan });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate study plan' });
  }
});

router.patch('/study-plan/tasks/:taskId', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    const userId = String(req.user.id);
    const { completed, locked } = req.body || {};

    if (isDBConnected()) {
      const plan = await StudyPlan.findOne({ userId });
      if (!plan) return res.status(404).json({ error: 'Study plan not found' });
      const task = plan.tasks.find((t) => t.id === req.params.taskId);
      if (!task) return res.status(404).json({ error: 'Task not found' });
      if (typeof completed === 'boolean') task.completed = completed;
      if (typeof locked === 'boolean') task.locked = locked;
      await plan.save();
      return res.json({ plan });
    }

    const store = getFallbackStore();
    const plan = (store.studyPlans || []).find((p) => String(p.userId) === userId);
    if (!plan) return res.status(404).json({ error: 'Study plan not found' });
    const task = (plan.tasks || []).find((t) => t.id === req.params.taskId);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    if (typeof completed === 'boolean') task.completed = completed;
    if (typeof locked === 'boolean') task.locked = locked;
    saveFallbackStore();
    return res.json({ plan });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update study task' });
  }
});

// ── Transparent Placement Readiness Summary ──────────────────────────────────

router.get('/readiness', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) return res.status(503).json({ error: 'Database unavailable' });
    const userId = String(req.user.id);
    let solvedCount = 0;
    let streak = 0;
    let acceptedCount = 0;
    let judgedCount = 0;
    let dueRevisions = 0;
    let completedTasks = 0;
    let totalTasks = 0;
    const todayEnd = new Date();
    todayEnd.setUTCHours(23, 59, 59, 999);

    if (isDBConnected()) {
      const [uData, accepted, judged, due, plan] = await Promise.all([
        UserData.findOne({ userId }).lean(),
        Submission.countDocuments({ userId, status: 'Accepted' }),
        Submission.countDocuments({ userId, status: { $in: JUDGED_STATUSES } }),
        RevisionItem.countDocuments({ userId, dueAt: { $lte: todayEnd } }),
        StudyPlan.findOne({ userId }).lean(),
      ]);
      solvedCount = uData?.solvedProblems?.length || 0;
      streak = uData?.streak || 0;
      acceptedCount = accepted;
      judgedCount = judged;
      dueRevisions = due;
      totalTasks = plan?.tasks?.length || 0;
      completedTasks = (plan?.tasks || []).filter((t) => t.completed).length;
    } else {
      const store = getFallbackStore();
      const uData = store.userData?.[userId] || {};
      solvedCount = uData.solvedProblems?.length || 0;
      streak = uData.streak || 0;
      const subs = (store.submissions || []).filter((s) => String(s.userId) === userId);
      acceptedCount = subs.filter((s) => s.status === 'Accepted').length;
      judgedCount = subs.filter((s) => JUDGED_STATUSES.includes(s.status)).length;
      dueRevisions = (store.revisionItems || []).filter(
        (i) => String(i.userId) === userId && new Date(i.dueAt).getTime() <= todayEnd.getTime()
      ).length;
      const plan = (store.studyPlans || []).find((p) => String(p.userId) === userId);
      totalTasks = plan?.tasks?.length || 0;
      completedTasks = (plan?.tasks || []).filter((t) => t.completed).length;
    }

    const acceptedRate = judgedCount > 0 ? Math.round((acceptedCount / judgedCount) * 100) : null;
    return res.json(
      computeReadinessSummary({
        solvedCount,
        acceptedRate,
        dueRevisions,
        completedTasks,
        totalTasks,
        streak,
      })
    );
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute readiness summary' });
  }
});

module.exports = router;
