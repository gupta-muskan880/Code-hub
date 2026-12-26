const express = require('express');
const router = express.Router();
const { protect } = require('./auth');
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { InterviewSession } = require('../models/PlatformModels');
const { assertDbOrDevFallback, ensureArray, makeFallbackId, logLearningActivity } = require('../repositories/store');
const { isValidObjectId } = require('../utils/sanitize');

router.use(protect);

router.get('/', async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const userId = String(req.user.id);
    const sessions = isDBConnected()
      ? await InterviewSession.find({ userId }).sort({ createdAt: -1 }).limit(50).lean()
      : ensureArray(getFallbackStore(), 'interviewSessions')
          .filter((s) => String(s.userId) === userId)
          .slice(0, 50);
    res.json({ sessions });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load interview sessions' });
  }
});

router.post('/', async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const {
      role = 'Software Engineer',
      roundType = 'dsa',
      topic = 'General',
      difficulty = 'Medium',
      durationMinutes = 30,
      mode = 'text',
      problemTitle = '',
      transcriptConsent = false,
      transcript = [],
      codeSnapshot = '',
      language = 'JavaScript',
      feedback = null,
      evaluationStatus = 'pending',
    } = req.body || {};

    const allowedRounds = ['dsa', 'technical', 'hr', 'behavioral', 'system_design'];
    const allowedDiff = ['Easy', 'Medium', 'Hard'];
    const doc = {
      userId: String(req.user.id),
      role: String(role).slice(0, 100),
      roundType: allowedRounds.includes(roundType) ? roundType : 'dsa',
      topic: String(topic).slice(0, 100),
      difficulty: allowedDiff.includes(difficulty) ? difficulty : 'Medium',
      durationMinutes: Math.max(10, Math.min(120, Number(durationMinutes) || 30)),
      mode: mode === 'voice' ? 'voice' : 'text',
      problemTitle: String(problemTitle).slice(0, 160),
      transcriptConsent: Boolean(transcriptConsent),
      // Only store transcript when user explicitly granted consent
      transcript: transcriptConsent && Array.isArray(transcript)
        ? transcript.slice(-40).map((m) => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: String(m.content || '').slice(0, 4000),
            at: new Date(),
          }))
        : [],
      codeSnapshot: String(codeSnapshot || '').slice(0, 20000),
      language: String(language || 'JavaScript').slice(0, 40),
      status: feedback ? 'completed' : 'active',
      feedback: (() => {
        if (!feedback || typeof feedback !== 'object' || Array.isArray(feedback)) return null;
        try {
          return JSON.stringify(feedback).length <= 16000 ? feedback : null;
        } catch {
          return null;
        }
      })(),
      evaluationStatus: ['pending', 'completed', 'unavailable'].includes(evaluationStatus) ? evaluationStatus : 'pending',
      startedAt: new Date(),
      endedAt: feedback ? new Date() : null,
    };

    if (isDBConnected()) {
      const created = await InterviewSession.create(doc);
      logLearningActivity(req.user.id, 'interview', { referenceId: String(created._id), topic: doc.roundType });
      return res.status(201).json({ session: created });
    }
    const store = getFallbackStore();
    const list = ensureArray(store, 'interviewSessions');
    const item = {
      _id: makeFallbackId('ivs'),
      ...doc,
      startedAt: doc.startedAt.toISOString(),
      endedAt: doc.endedAt ? doc.endedAt.toISOString() : null,
      createdAt: new Date().toISOString(),
    };
    list.unshift(item);
    saveFallbackStore();
    logLearningActivity(req.user.id, 'interview', { referenceId: item._id, topic: doc.roundType });
    res.status(201).json({ session: item });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save interview session' });
  }
});

router.delete('/:id', async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const userId = String(req.user.id);
    if (isDBConnected()) {
      if (!isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Session not found' });
      const deleted = await InterviewSession.findOneAndDelete({ _id: req.params.id, userId });
      if (!deleted) return res.status(404).json({ error: 'Session not found' });
      return res.json({ deleted: true });
    }
    const store = getFallbackStore();
    const list = ensureArray(store, 'interviewSessions');
    const before = list.length;
    store.interviewSessions = list.filter((s) => !(String(s._id) === String(req.params.id) && String(s.userId) === userId));
    if (store.interviewSessions.length === before) return res.status(404).json({ error: 'Session not found' });
    saveFallbackStore();
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete interview session' });
  }
});

module.exports = router;
