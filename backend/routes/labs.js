const express = require('express');
const router = express.Router();
const { CS_MODULES, CS_QUESTIONS, APTITUDE_QUESTIONS, APTITUDE_FORMULAS, stripAnswerKey } = require('../data/labsData');
const { protect } = require('./auth');
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { QuizAttempt } = require('../models/PlatformModels');
const { assertDbOrDevFallback, ensureArray, makeFallbackId, logLearningActivity } = require('../repositories/store');

// ── CS Fundamentals (10 Modules, 165 Verified Questions) ─────────────────────
router.get('/cs/modules', (req, res) => {
  res.json({ modules: CS_MODULES, totalQuestions: CS_QUESTIONS.length });
});

router.get('/cs/questions', (req, res) => {
  const { module: mod, difficulty, limit } = req.query || {};
  let list = mod && mod !== 'All' ? CS_QUESTIONS.filter((q) => q.module === mod) : CS_QUESTIONS;
  if (difficulty && difficulty !== 'All') {
    list = list.filter((q) => (q.difficulty || '').toLowerCase() === String(difficulty).toLowerCase());
  }
  const lim = Math.min(200, Math.max(1, Number(limit) || list.length || 1));
  const selected = list.slice(0, lim);
  // NEVER expose answer keys before quiz submission
  res.json({ questions: selected.map(stripAnswerKey), total: selected.length, availableTotal: list.length });
});

router.post('/cs/submit', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const { answers, moduleOrTopic = 'mixed', timed = false, durationSeconds = null } = req.body || {};
    if (!answers || typeof answers !== 'object') {
      return res.status(400).json({ error: 'answers object mapping questionId -> optionIndex is required' });
    }
    const results = [];
    const storedAnswers = [];
    let correct = 0;
    for (const [qId, picked] of Object.entries(answers)) {
      const q = CS_QUESTIONS.find((item) => item.id === qId);
      if (!q) continue;
      const isCorrect = Number(picked) === q.correctIndex;
      if (isCorrect) correct++;
      results.push({ id: q.id, topic: q.module, picked: Number(picked), correctIndex: q.correctIndex, isCorrect, explanation: q.explanation });
      storedAnswers.push({ questionId: q.id, topic: q.module, picked: Number(picked), correctIndex: q.correctIndex, isCorrect });
    }
    const total = results.length;
    const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
    const doc = {
      userId: String(req.user.id),
      lab: 'cs',
      moduleOrTopic: String(moduleOrTopic).slice(0, 80),
      timed: Boolean(timed),
      durationSeconds: typeof durationSeconds === 'number' ? Math.max(0, Math.round(durationSeconds)) : null,
      score: correct,
      total,
      percentage,
      answers: storedAnswers,
    };

    let attemptId = null;
    if (isDBConnected()) {
      const saved = await QuizAttempt.create(doc);
      attemptId = saved._id;
    } else {
      const store = getFallbackStore();
      const list = ensureArray(store, 'quizAttempts');
      attemptId = makeFallbackId('quiz');
      list.unshift({ _id: attemptId, ...doc, createdAt: new Date().toISOString() });
      saveFallbackStore();
    }

    logLearningActivity(req.user.id, 'cs_quiz', {
      referenceId: String(attemptId),
      topic: doc.moduleOrTopic,
      metadata: { score: correct, total, percentage },
    });

    res.json({ attemptId, score: correct, total, percentage, results });
  } catch (err) {
    res.status(500).json({ error: 'Failed to grade CS quiz' });
  }
});

// ── Aptitude & Reasoning (15 Topics, 150 Verified Questions) ─────────────────
router.get('/aptitude/formulas', (req, res) => {
  res.json({ formulas: APTITUDE_FORMULAS });
});

router.get('/aptitude/questions', (req, res) => {
  const { topic, difficulty, limit } = req.query || {};
  let list = topic && topic !== 'All' ? APTITUDE_QUESTIONS.filter((q) => q.topic === topic) : APTITUDE_QUESTIONS;
  if (difficulty && difficulty !== 'All') {
    list = list.filter((q) => (q.difficulty || '').toLowerCase() === String(difficulty).toLowerCase());
  }
  const lim = Math.min(200, Math.max(1, Number(limit) || list.length || 1));
  const selected = list.slice(0, lim);
  res.json({
    topics: [...new Set(APTITUDE_QUESTIONS.map((q) => q.topic))],
    questions: selected.map(stripAnswerKey),
    total: selected.length,
    availableTotal: list.length,
    formulas: APTITUDE_FORMULAS,
  });
});

router.post('/aptitude/submit', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const { answers, moduleOrTopic = 'mixed', timed = false, durationSeconds = null } = req.body || {};
    if (!answers || typeof answers !== 'object') {
      return res.status(400).json({ error: 'answers object mapping questionId -> optionIndex is required' });
    }
    const results = [];
    const storedAnswers = [];
    let correct = 0;
    for (const [qId, picked] of Object.entries(answers)) {
      const q = APTITUDE_QUESTIONS.find((item) => item.id === qId);
      if (!q) continue;
      const isCorrect = Number(picked) === q.correctIndex;
      if (isCorrect) correct++;
      results.push({ id: q.id, topic: q.topic, picked: Number(picked), correctIndex: q.correctIndex, isCorrect, explanation: q.explanation });
      storedAnswers.push({ questionId: q.id, topic: q.topic, picked: Number(picked), correctIndex: q.correctIndex, isCorrect });
    }
    const total = results.length;
    const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
    const doc = {
      userId: String(req.user.id),
      lab: 'aptitude',
      moduleOrTopic: String(moduleOrTopic).slice(0, 80),
      timed: Boolean(timed),
      durationSeconds: typeof durationSeconds === 'number' ? Math.max(0, Math.round(durationSeconds)) : null,
      score: correct,
      total,
      percentage,
      answers: storedAnswers,
    };

    let attemptId = null;
    if (isDBConnected()) {
      const saved = await QuizAttempt.create(doc);
      attemptId = saved._id;
    } else {
      const store = getFallbackStore();
      const list = ensureArray(store, 'quizAttempts');
      attemptId = makeFallbackId('apt');
      list.unshift({ _id: attemptId, ...doc, createdAt: new Date().toISOString() });
      saveFallbackStore();
    }

    logLearningActivity(req.user.id, 'aptitude_quiz', {
      referenceId: String(attemptId),
      topic: doc.moduleOrTopic,
      metadata: { score: correct, total, percentage },
    });

    res.json({ attemptId, score: correct, total, percentage, results });
  } catch (err) {
    res.status(500).json({ error: 'Failed to grade Aptitude quiz' });
  }
});

// ── Attempt History & Weak-Topic Analytics ───────────────────────────────────
router.get('/attempts/me', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const userId = String(req.user.id);
    const lab = req.query.lab && ['cs', 'aptitude'].includes(req.query.lab) ? req.query.lab : null;
    const attempts = isDBConnected()
      ? await QuizAttempt.find({ userId, ...(lab ? { lab } : {}) }).sort({ createdAt: -1 }).limit(50).lean()
      : ensureArray(getFallbackStore(), 'quizAttempts')
          .filter((a) => String(a.userId) === userId && (!lab || a.lab === lab))
          .slice(0, 50);

    // Aggregate per-topic accuracy to surface weak topics honestly
    const topicStats = {};
    for (const att of attempts) {
      for (const ans of att.answers || []) {
        const t = ans.topic || att.moduleOrTopic || 'General';
        if (!topicStats[t]) topicStats[t] = { topic: t, correct: 0, total: 0 };
        topicStats[t].total += 1;
        if (ans.isCorrect) topicStats[t].correct += 1;
      }
    }
    const weakTopics = Object.values(topicStats)
      .map((t) => ({ ...t, accuracy: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0 }))
      .sort((a, b) => a.accuracy - b.accuracy);

    res.json({ attempts, weakTopics });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load quiz attempts' });
  }
});

module.exports = router;
