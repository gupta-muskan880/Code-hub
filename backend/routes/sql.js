const express = require('express');
const router = express.Router();
const { SQL_PROBLEMS, sanitizeSqlProblem } = require('../data/sqlProblems');
const { executeSqlInSandbox, compareSqlResults } = require('../services/sqlSandbox');
const { protect, optionalProtect } = require('./auth');
const { getFallbackStore, saveFallbackStore, isDBConnected } = require('../db');

router.get('/problems', (req, res) => {
  res.json({ problems: SQL_PROBLEMS.map(sanitizeSqlProblem), total: SQL_PROBLEMS.length });
});

router.get('/problems/:id', (req, res) => {
  const prob = SQL_PROBLEMS.find((p) => p.id === req.params.id);
  if (!prob) return res.status(404).json({ error: 'SQL problem not found' });
  res.json(sanitizeSqlProblem(prob));
});

router.post('/run', optionalProtect, async (req, res) => {
  const { problemId, query } = req.body || {};
  const prob = SQL_PROBLEMS.find((p) => p.id === problemId);
  if (!prob) return res.status(404).json({ error: 'SQL problem not found' });
  const pubDs = prob.datasets.find((d) => !d.isHidden);
  if (!pubDs) return res.status(422).json({ error: 'No sample dataset configured.' });

  const actual = await executeSqlInSandbox(pubDs.setupSql, query);
  if (!actual.ok) return res.status(400).json({ ok: false, error: actual.error, timedOut: Boolean(actual.timedOut) });
  const expected = await executeSqlInSandbox(pubDs.setupSql, prob.referenceSql);
  const matched = expected.ok && compareSqlResults(actual.rows, expected.rows, prob.orderSensitive);

  res.json({
    ok: true,
    judged: false,
    matchedSample: matched,
    columns: actual.columns,
    rows: actual.rows,
    truncated: actual.truncated,
    expectedRows: expected.ok ? expected.rows : [],
  });
});

router.post('/submit', protect, async (req, res) => {
  const { problemId, query } = req.body || {};
  const prob = SQL_PROBLEMS.find((p) => p.id === problemId);
  if (!prob) return res.status(404).json({ error: 'SQL problem not found' });

  let passed = 0;
  let errorMsg = '';
  let timedOut = false;

  for (const ds of prob.datasets) {
    const actual = await executeSqlInSandbox(ds.setupSql, query);
    if (!actual.ok) {
      errorMsg = ds.isHidden ? 'Query failed on a hidden dataset.' : actual.error;
      timedOut = Boolean(actual.timedOut);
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

  const total = prob.datasets.length;
  const status = timedOut
    ? 'Time Limit Exceeded'
    : errorMsg
      ? 'Runtime Error'
      : passed === total
        ? 'Accepted'
        : 'Wrong Answer';

  const record = {
    _id: 'sqlsub_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    userId: String(req.user.id),
    problemId: prob.id,
    problemTitle: prob.title,
    status,
    passed,
    total,
    createdAt: new Date().toISOString(),
  };
  const store = getFallbackStore();
  if (!Array.isArray(store.sqlSubmissions)) store.sqlSubmissions = [];
  store.sqlSubmissions.unshift(record);
  if (!isDBConnected()) saveFallbackStore();

  res.json({ submissionId: record._id, status, testsPassed: passed, totalTests: total, error: errorMsg });
});

router.get('/submissions/me', protect, (req, res) => {
  const store = getFallbackStore();
  const list = (store.sqlSubmissions || []).filter((s) => String(s.userId) === String(req.user.id)).slice(0, 30);
  res.json({ submissions: list });
});

module.exports = router;
