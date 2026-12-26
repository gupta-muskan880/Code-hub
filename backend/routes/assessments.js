const express = require('express');
const router = express.Router();
const { protect } = require('./auth');
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { CS_QUESTIONS, APTITUDE_QUESTIONS } = require('../data/labsData');
const { AssessmentAttempt } = require('../models/PlatformModels');
const { assertDbOrDevFallback, ensureArray, makeFallbackId, logLearningActivity } = require('../repositories/store');
const { isValidObjectId } = require('../utils/sanitize');

const VERBAL_BANK = [
  {
    id: 'verb-1',
    topic: 'Grammar',
    prompt: 'Choose the grammatically correct sentence:',
    options: [
      'Neither the manager nor the engineers were informed.',
      'Neither the manager nor the engineers was informed.',
      'Neither the manager or the engineers were informed.',
      'Neither the manager nor the engineers is informed.',
    ],
    correctIndex: 0,
    explanation: 'With "neither...nor", the verb agrees with the nearer subject ("engineers" -> "were").',
  },
  {
    id: 'verb-2',
    topic: 'Vocabulary',
    prompt: 'Which word is closest in meaning to "IDEMPOTENT" in technical writing?',
    options: ['Repeatable with the same result', 'Randomly changing', 'Temporarily offline', 'Overly complex'],
    correctIndex: 0,
    explanation: 'An idempotent operation produces the same state whether applied once or multiple times.',
  },
  {
    id: 'verb-3',
    topic: 'Sentence Correction',
    prompt: 'Select the clearest, most concise revision: "Due to the fact that the server crashed, users could not log in."',
    options: [
      'Because the server crashed, users could not log in.',
      'Due to the server crashing in fact, users could not log in.',
      'The server crashed due to the fact of users logging in.',
      'Users could not log in because of the fact that server crashed.',
    ],
    correctIndex: 0,
    explanation: '"Because" replaces the wordy phrase "Due to the fact that" directly.',
  },
  {
    id: 'verb-4',
    topic: 'Grammar',
    prompt: 'Each of the microservices ___ its own database schema.',
    options: ['maintains', 'maintain', 'are maintaining', 'have maintained'],
    correctIndex: 0,
    explanation: '"Each" is singular and takes the singular verb "maintains".',
  },
  {
    id: 'verb-5',
    topic: 'Vocabulary',
    prompt: 'Choose the antonym of "EPHEMERAL":',
    options: ['Permanent', 'Temporary', 'Brief', 'Volatile'],
    correctIndex: 0,
    explanation: 'Ephemeral means short-lived; permanent is its direct antonym.',
  },
  {
    id: 'verb-6',
    topic: 'Reading Comprehension',
    prompt: 'If a design doc states "Caching reduces p99 latency at the cost of stale reads", which trade-off is acknowledged?',
    options: [
      'Faster tail response time vs eventual consistency',
      'Lower memory usage vs higher CPU cost',
      'Stronger encryption vs slower DNS',
      'Zero downtime vs higher storage price',
    ],
    correctIndex: 0,
    explanation: 'Caching speeds up reads (lower latency) while risking serving slightly outdated (stale) data.',
  },
];

const TEMPLATES = [
  {
    id: 'full_placement',
    title: 'Full Placement Mock Test',
    description: 'Timed simulation spanning CS Fundamentals, Aptitude & Reasoning, and Verbal Ability.',
    durationMinutes: 30,
    counts: { cs: 10, aptitude: 8, verbal: 4 },
  },
  {
    id: 'cs_sprint',
    title: 'CS Fundamentals Speed Check',
    description: 'Focused timed MCQ check across DBMS, OS, CN, OOP, REST, Web, and Cloud.',
    durationMinutes: 15,
    counts: { cs: 15, aptitude: 0, verbal: 0 },
  },
  {
    id: 'aptitude_mock',
    title: 'Quantitative & Reasoning Mock',
    description: 'Curated timed practice modeled on common campus placement aptitude sections.',
    durationMinutes: 20,
    counts: { cs: 0, aptitude: 15, verbal: 5 },
  },
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function stripAttemptAnswers(attempt) {
  const obj = attempt.toObject ? attempt.toObject() : { ...attempt };
  const isFinished = obj.status === 'submitted' || obj.status === 'auto_submitted';
  obj.questions = (obj.questions || []).map((q) => {
    if (isFinished) return q;
    const { correctIndex, explanation, isCorrect, ...safe } = q;
    return safe;
  });
  return obj;
}

router.get('/templates', (req, res) => {
  res.json({
    templates: TEMPLATES,
    disclaimer: 'Practice simulations inspired by public placement formats — not affiliated with any company or official recruitment exam.',
  });
});

router.post('/start', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const { templateId = 'full_placement', durationMinutes } = req.body || {};
    const tpl = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0];
    const dur = Math.max(5, Math.min(180, Number(durationMinutes) || tpl.durationMinutes));

    const pickedCs = shuffle(CS_QUESTIONS).slice(0, tpl.counts.cs).map((q) => ({
      questionId: q.id,
      section: 'cs',
      topic: q.module,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      pickedIndex: null,
      isCorrect: null,
    }));
    const pickedApt = shuffle(APTITUDE_QUESTIONS).slice(0, tpl.counts.aptitude).map((q) => ({
      questionId: q.id,
      section: 'aptitude',
      topic: q.topic,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      pickedIndex: null,
      isCorrect: null,
    }));
    const pickedVerb = shuffle(VERBAL_BANK).slice(0, tpl.counts.verbal).map((q) => ({
      questionId: q.id,
      section: 'verbal',
      topic: q.topic,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      pickedIndex: null,
      isCorrect: null,
    }));

    const questions = [...pickedCs, ...pickedApt, ...pickedVerb];
    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + dur * 60000);

    const doc = {
      userId: String(req.user.id),
      title: tpl.title,
      category: tpl.id,
      durationMinutes: dur,
      startedAt,
      expiresAt,
      status: 'in_progress',
      questions,
      score: 0,
      totalQuestions: questions.length,
      percentage: 0,
      sectionBreakdown: {},
    };

    if (isDBConnected()) {
      const created = await AssessmentAttempt.create(doc);
      return res.status(201).json({ attempt: stripAttemptAnswers(created) });
    }
    const store = getFallbackStore();
    const list = ensureArray(store, 'assessmentAttempts');
    const item = {
      _id: makeFallbackId('asm'),
      ...doc,
      startedAt: startedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      createdAt: startedAt.toISOString(),
    };
    list.unshift(item);
    saveFallbackStore();
    return res.status(201).json({ attempt: stripAttemptAnswers(item) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to start placement assessment' });
  }
});

router.post('/:id/submit', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const userId = String(req.user.id);
    const answers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};

    let attempt = null;
    if (isDBConnected()) {
      if (!isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Assessment not found' });
      attempt = await AssessmentAttempt.findOne({ _id: req.params.id, userId });
    } else {
      attempt = ensureArray(getFallbackStore(), 'assessmentAttempts').find(
        (a) => String(a._id) === String(req.params.id) && String(a.userId) === userId
      );
    }
    if (!attempt) return res.status(404).json({ error: 'Assessment not found' });
    if (attempt.status !== 'in_progress') {
      return res.json({ attempt: stripAttemptAnswers(attempt), alreadySubmitted: true });
    }

    const EXPIRY_GRACE_MS = 15 * 1000;
    const expired = Date.now() > new Date(attempt.expiresAt).getTime() + EXPIRY_GRACE_MS;
    let score = 0;
    const sectionBreakdown = {};

    for (const q of attempt.questions || []) {
      // Do not accept late answers submitted past expiresAt (+ small network grace).
      if (expired) {
        q.pickedIndex = Number.isInteger(q.pickedIndex) ? q.pickedIndex : null;
      } else {
        const rawPick = answers[q.questionId];
        const picked = rawPick !== undefined && rawPick !== null ? Number(rawPick) : null;
        q.pickedIndex = Number.isInteger(picked) && picked >= 0 && picked < (q.options || []).length ? picked : null;
      }
      q.isCorrect = q.pickedIndex !== null && q.pickedIndex === q.correctIndex;
      if (q.isCorrect) score++;

      if (!sectionBreakdown[q.section]) sectionBreakdown[q.section] = { correct: 0, total: 0 };
      sectionBreakdown[q.section].total += 1;
      if (q.isCorrect) sectionBreakdown[q.section].correct += 1;
    }

    attempt.score = score;
    attempt.totalQuestions = (attempt.questions || []).length;
    attempt.percentage = attempt.totalQuestions > 0 ? Math.round((score / attempt.totalQuestions) * 100) : 0;
    attempt.sectionBreakdown = sectionBreakdown;
    attempt.status = expired ? 'auto_submitted' : 'submitted';
    attempt.submittedAt = new Date();

    if (isDBConnected()) {
      await attempt.save();
    } else {
      attempt.submittedAt = attempt.submittedAt.toISOString();
      saveFallbackStore();
    }

    logLearningActivity(userId, 'assessment', {
      referenceId: String(attempt._id),
      topic: attempt.category,
      metadata: { score: attempt.score, total: attempt.totalQuestions, percentage: attempt.percentage },
    });

    res.json({ attempt: stripAttemptAnswers(attempt) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit assessment' });
  }
});

router.get('/history/me', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const userId = String(req.user.id);
    const list = isDBConnected()
      ? await AssessmentAttempt.find({ userId }).sort({ createdAt: -1 }).limit(30).lean()
      : ensureArray(getFallbackStore(), 'assessmentAttempts')
          .filter((a) => String(a.userId) === userId)
          .slice(0, 30);

    const summary = list.map((a) => ({
      _id: a._id,
      title: a.title,
      category: a.category,
      durationMinutes: a.durationMinutes,
      status: a.status,
      score: a.score,
      totalQuestions: a.totalQuestions,
      percentage: a.percentage,
      sectionBreakdown: a.sectionBreakdown,
      startedAt: a.startedAt,
      submittedAt: a.submittedAt,
    }));
    res.json({ attempts: summary });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load assessment history' });
  }
});

module.exports = router;
