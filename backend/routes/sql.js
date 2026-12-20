const express = require('express');
const router = express.Router();
const { SQL_PROBLEMS, sanitizeSqlProblem } = require('../data/sqlProblems');
const { executeSqlInSandbox, compareSqlResults } = require('../services/sqlSandbox');
const { protect, optionalProtect } = require('./auth');
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { SQLSubmission } = require('../models/PlatformModels');
const { assertDbOrDevFallback, ensureArray, makeFallbackId, logLearningActivity } = require('../repositories/store');

// ── SQL Problem Catalog with difficulty / topic / search filters ──────────────
router.get('/problems', (req, res) => {
  const { difficulty, topic, search } = req.query || {};
  let list = SQL_PROBLEMS;
  if (difficulty && difficulty !== 'All') {
    list = list.filter((p) => (p.difficulty || '').toLowerCase() === String(difficulty).toLowerCase());
  }
  if (topic && topic !== 'All') {
    const t = String(topic).toLowerCase();
    list = list.filter(
      (p) =>
        (p.topic || '').toLowerCase().includes(t) ||
        (p.tags || []).some((tag) => String(tag).toLowerCase().includes(t))
    );
  }
  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase();
    list = list.filter(
      (p) =>
        (p.title || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
    );
  }
  const topics = [...new Set(SQL_PROBLEMS.flatMap((p) => p.tags || (p.topic ? [p.topic] : [])))].sort();
  res.json({
    problems: list.map(sanitizeSqlProblem),
    total: list.length,
    allTotal: SQL_PROBLEMS.length,
    topics,
  });
});

router.get('/problems/:id', async (req, res) => {
  const prob = SQL_PROBLEMS.find((p) => p.id === req.params.id);
  if (!prob) return res.status(404).json({ error: 'SQL problem not found' });
  const safe = sanitizeSqlProblem(prob);

  // Include sample table preview derived safely from the PUBLIC dataset only
  const pubDs = (prob.datasets || []).find((d) => !d.isHidden);
  let samplePreview = [];
  if (pubDs && req.query.preview !== 'false') {
    try {
      const tableRes = await executeSqlInSandbox(
        pubDs.setupSql,
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      );
      if (tableRes.ok) {
        for (const r of (tableRes.rows || []).slice(0, 6)) {
          const tableName = String(r.name || '');
          if (!/^[a-zA-Z0-9_]+$/.test(tableName)) continue;
          const previewRes = await executeSqlInSandbox(pubDs.setupSql, `SELECT * FROM "${tableName}" LIMIT 5`);
          if (previewRes.ok) {
            samplePreview.push({
              table: tableName,
              columns: previewRes.columns,
              rows: previewRes.rows,
            });
          }
        }
      }
    } catch (_) {}
  }

  res.json({ ...safe, samplePreview });
});

router.post('/run', optionalProtect, async (req, res) => {
  const { problemId, query } = req.body || {};
  const prob = SQL_PROBLEMS.find((p) => p.id === problemId);
  if (!prob) return res.status(404).json({ error: 'SQL problem not found' });
  const pubDs = prob.datasets.find((d) => !d.isHidden);
  if (!pubDs) return res.status(422).json({ error: 'No sample dataset configured.' });

  const started = Date.now();
  const actual = await executeSqlInSandbox(pubDs.setupSql, query);
  const executionMs = Date.now() - started;
  if (!actual.ok) {
    return res.status(actual.busy ? 429 : 400).json({
      ok: false,
      error: actual.error,
      timedOut: Boolean(actual.timedOut),
      executionMs,
    });
  }
  const expected = await executeSqlInSandbox(pubDs.setupSql, prob.referenceSql);
  const matched = expected.ok && compareSqlResults(actual.rows, expected.rows, prob.orderSensitive);

  res.json({
    ok: true,
    judged: false,
    matchedSample: matched,
    columns: actual.columns,
    rows: actual.rows,
    truncated: actual.truncated,
    byteSize: actual.byteSize,
    executionMs,
    expectedRows: expected.ok ? expected.rows : [],
  });
});

router.post('/submit', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  const { problemId, query } = req.body || {};
  const prob = SQL_PROBLEMS.find((p) => p.id === problemId);
  if (!prob) return res.status(404).json({ error: 'SQL problem not found' });

  let passed = 0;
  let errorMsg = '';
  let timedOut = false;
  let busy = false;
  const started = Date.now();

  for (const ds of prob.datasets) {
    const actual = await executeSqlInSandbox(ds.setupSql, query);
    if (!actual.ok) {
      errorMsg = ds.isHidden ? 'Query failed on a hidden dataset.' : actual.error;
      timedOut = Boolean(actual.timedOut);
      busy = Boolean(actual.busy);
      break;
    }
    const expected = await executeSqlInSandbox(ds.setupSql, prob.referenceSql);
    if (!expected.ok) {
      return res.status(500).json({ status: 'Internal Judge Error', error: 'Reference dataset evaluation failed.' });
    }
    if (compareSqlResults(actual.rows, expected.rows, prob.orderSensitive)) {
      passed++;
    }
  }

  const executionMs = Date.now() - started;
  if (busy) {
    return res.status(429).json({ status: 'Internal Judge Error', error: 'SQL sandbox is busy. Please retry.' });
  }

  const total = prob.datasets.length;
  const status = timedOut
    ? 'Time Limit Exceeded'
    : errorMsg
      ? 'Runtime Error'
      : passed === total
        ? 'Accepted'
        : 'Wrong Answer';

  const doc = {
    userId: String(req.user.id),
    problemId: prob.id,
    problemTitle: prob.title,
    query: String(query || '').slice(0, 5000),
    status,
    passed,
    total,
    executionMs,
  };

  let submissionId = null;
  if (isDBConnected()) {
    const saved = await SQLSubmission.create(doc);
    submissionId = saved._id;
  } else {
    const store = getFallbackStore();
    const list = ensureArray(store, 'sqlSubmissions');
    submissionId = makeFallbackId('sqlsub');
    list.unshift({ _id: submissionId, ...doc, createdAt: new Date().toISOString() });
    saveFallbackStore();
  }

  logLearningActivity(req.user.id, 'sql_submit', {
    referenceId: prob.id,
    topic: prob.topic || 'SQL',
    metadata: { status, passed, total },
  });

  res.json({ submissionId, status, testsPassed: passed, totalTests: total, executionMs, error: errorMsg });
});

router.get('/submissions/me', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const userId = String(req.user.id);
    const problemId = req.query.problemId ? String(req.query.problemId) : null;
    if (isDBConnected()) {
      const filter = { userId, ...(problemId ? { problemId } : {}) };
      const list = await SQLSubmission.find(filter).sort({ createdAt: -1 }).limit(50).lean();
      return res.json({ submissions: list });
    }
    const store = getFallbackStore();
    let list = ensureArray(store, 'sqlSubmissions').filter((s) => String(s.userId) === userId);
    if (problemId) list = list.filter((s) => s.problemId === problemId);
    return res.json({ submissions: list.slice(0, 50) });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load SQL submissions' });
  }
});

router.get('/analytics/me', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const userId = String(req.user.id);
    const list = isDBConnected()
      ? await SQLSubmission.find({ userId }).sort({ createdAt: -1 }).limit(500).lean()
      : ensureArray(getFallbackStore(), 'sqlSubmissions').filter((s) => String(s.userId) === userId);

    const solvedIds = [...new Set(list.filter((s) => s.status === 'Accepted').map((s) => s.problemId))];
    const accepted = list.filter((s) => s.status === 'Accepted').length;
    const totalAttempts = list.length;
    const byDifficulty = { Easy: 0, Medium: 0, Hard: 0 };
    for (const id of solvedIds) {
      const p = SQL_PROBLEMS.find((item) => item.id === id);
      if (p && byDifficulty[p.difficulty] !== undefined) byDifficulty[p.difficulty]++;
    }
    res.json({
      solvedCount: solvedIds.length,
      totalProblems: SQL_PROBLEMS.length,
      solvedIds,
      totalAttempts,
      acceptedCount: accepted,
      accuracyPercent: totalAttempts > 0 ? Math.round((accepted / totalAttempts) * 100) : null,
      byDifficulty,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load SQL analytics' });
  }
});

module.exports = router;
