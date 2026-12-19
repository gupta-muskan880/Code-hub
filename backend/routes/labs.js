const express = require('express');
const router = express.Router();
const { CS_MODULES, CS_QUESTIONS, APTITUDE_QUESTIONS, stripAnswerKey } = require('../data/labsData');
const { protect } = require('./auth');
const { getFallbackStore, saveFallbackStore, isDBConnected } = require('../db');

// ── CS Fundamentals ──────────────────────────────────────────────────────────
router.get('/cs/modules', (req, res) => {
  res.json({ modules: CS_MODULES });
});

router.get('/cs/questions', (req, res) => {
  const mod = req.query.module;
  const list = mod ? CS_QUESTIONS.filter((q) => q.module === mod) : CS_QUESTIONS;
  // NEVER expose answer keys before quiz submission
  res.json({ questions: list.map(stripAnswerKey), total: list.length });
});

router.post('/cs/submit', protect, (req, res) => {
  const answers = req.body?.answers;
  if (!answers || typeof answers !== 'object') {
    return res.status(400).json({ error: 'answers object mapping questionId -> optionIndex is required' });
  }
  const results = [];
  let correct = 0;
  for (const [qId, picked] of Object.entries(answers)) {
    const q = CS_QUESTIONS.find((item) => item.id === qId);
    if (!q) continue;
    const isCorrect = Number(picked) === q.correctIndex;
    if (isCorrect) correct++;
    results.push({ id: q.id, picked: Number(picked), correctIndex: q.correctIndex, isCorrect, explanation: q.explanation });
  }
  const store = getFallbackStore();
  if (!Array.isArray(store.quizAttempts)) store.quizAttempts = [];
  store.quizAttempts.unshift({
    _id: 'quiz_' + Date.now(),
    userId: String(req.user.id),
    lab: 'cs',
    score: correct,
    total: results.length,
    createdAt: new Date().toISOString(),
  });
  if (!isDBConnected()) saveFallbackStore();
  res.json({ score: correct, total: results.length, results });
});

// ── Aptitude & Reasoning ─────────────────────────────────────────────────────
router.get('/aptitude/questions', (req, res) => {
  const topic = req.query.topic;
  const list = topic ? APTITUDE_QUESTIONS.filter((q) => q.topic === topic) : APTITUDE_QUESTIONS;
  res.json({
    topics: [...new Set(APTITUDE_QUESTIONS.map((q) => q.topic))],
    questions: list.map(stripAnswerKey),
    total: list.length,
  });
});

router.post('/aptitude/submit', protect, (req, res) => {
  const answers = req.body?.answers;
  if (!answers || typeof answers !== 'object') {
    return res.status(400).json({ error: 'answers object mapping questionId -> optionIndex is required' });
  }
  const results = [];
  let correct = 0;
  for (const [qId, picked] of Object.entries(answers)) {
    const q = APTITUDE_QUESTIONS.find((item) => item.id === qId);
    if (!q) continue;
    const isCorrect = Number(picked) === q.correctIndex;
    if (isCorrect) correct++;
    results.push({ id: q.id, picked: Number(picked), correctIndex: q.correctIndex, isCorrect, explanation: q.explanation });
  }
  const store = getFallbackStore();
  if (!Array.isArray(store.quizAttempts)) store.quizAttempts = [];
  store.quizAttempts.unshift({
    _id: 'apt_' + Date.now(),
    userId: String(req.user.id),
    lab: 'aptitude',
    score: correct,
    total: results.length,
    createdAt: new Date().toISOString(),
  });
  if (!isDBConnected()) saveFallbackStore();
  res.json({ score: correct, total: results.length, results });
});

module.exports = router;
