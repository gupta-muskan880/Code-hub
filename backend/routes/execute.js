const express = require('express');
const router = express.Router();
const executionService = require('../services/executionService');
const Problem = require('../models/Problem');
const Submission = require('../models/Submission');
const UserData = require('../models/UserData');
const JudgeIssue = require('../models/JudgeIssue');
const { isDBConnected, isProdFallbackBlocked, getFallbackStore, saveFallbackStore } = require('../db');
const { protect, optionalProtect, adminOnly } = require('./auth');
const { getLanguageConfig } = require('../utils/languages');
const { isValidObjectId } = require('../utils/sanitize');
const { getAuthoritativeTestCases } = require('../services/hiddenTestLoader');
const { checkAndAwardBadges, updateStreakUTC, createEmptyUserData } = require('../utils/badges');
const { MistakeRecord, RevisionItem } = require('../models/Learning');
const { classifySubmissionMistake, REVISION_INTERVALS } = require('../services/learningService');
const { logLearningActivity } = require('../repositories/store');
const {
  VERDICTS,
  JUDGED_STATUSES,
  UNAVAILABLE_METRIC,
  getValidTestCases,
  hasValidTestCases,
  classifySubmissionVerdict,
  aggregateMetrics,
  sanitizeCaseResultForClient,
  pickSafeTopLevelError,
} = require('../utils/judging');

async function loadProblemById(problemId) {
  if (isDBConnected()) {
    if (!isValidObjectId(String(problemId))) return null;
    return Problem.findById(problemId);
  }
  const store = getFallbackStore();
  return (store.problems || []).find((p) => String(p._id) === String(problemId)) || null;
}

async function recordJudgeIssue(problemId, problemTitle, reason = 'no_valid_test_cases') {
  const pid = String(problemId);
  const now = new Date();
  try {
    if (isDBConnected()) {
      await JudgeIssue.findOneAndUpdate(
        { problemId: pid },
        {
          $set: { problemTitle: problemTitle || '', reason, resolved: false, lastReportedAt: now },
          $inc: { occurrences: 1 },
        },
        { upsert: true, new: true }
      );
      return;
    }
    const store = getFallbackStore();
    if (!Array.isArray(store.judgeIssues)) store.judgeIssues = [];
    const existing = store.judgeIssues.find((item) => String(item.problemId) === pid);
    if (existing) {
      existing.occurrences = (existing.occurrences || 0) + 1;
      existing.problemTitle = problemTitle || existing.problemTitle || '';
      existing.reason = reason;
      existing.resolved = false;
      existing.lastReportedAt = now.toISOString();
    } else {
      store.judgeIssues.push({
        problemId: pid,
        problemTitle: problemTitle || '',
        reason,
        occurrences: 1,
        resolved: false,
        lastReportedAt: now.toISOString(),
      });
    }
    saveFallbackStore();
  } catch (err) {
    console.warn('Failed to record judge issue:', err.message);
  }
}

function validateCodeAndLanguage(body) {
  const { code, language } = body || {};
  if (typeof code !== 'string' || !code.trim()) {
    return { errorStatus: 400, errorMessage: 'Code required' };
  }
  if (Buffer.byteLength(code, 'utf8') > executionService.MAX_CODE_BYTES) {
    return { errorStatus: 413, errorMessage: `Code too large (max ${executionService.MAX_CODE_BYTES / 1000}KB)` };
  }
  // Reject missing, empty, or unsupported languages explicitly (never default to JS).
  if (typeof language !== 'string' || !language.trim()) {
    return { errorStatus: 400, errorMessage: 'Programming language is required' };
  }
  const langConfig = getLanguageConfig(language);
  if (!langConfig) {
    return { errorStatus: 400, errorMessage: `Unsupported language: ${language}` };
  }
  return { code, langConfig };
}

/**
 * POST /execute/run — Run Code against visible sample test cases OR custom stdin.
 * - Never touches hidden test cases.
 * - Never records a Submission or marks a problem as solved.
 * - Never implies correctness from successful execution alone.
 */
router.post('/run', optionalProtect, async (req, res, next) => {
  try {
    const validated = validateCodeAndLanguage(req.body);
    if (validated.errorStatus) {
      return res.status(validated.errorStatus).json({ error: validated.errorMessage });
    }
    const { code, langConfig } = validated;
    const { mode = 'custom', problemId, stdin = '' } = req.body || {};

    // Sample test case mode: evaluate visible (non-hidden) test cases only
    if (mode === 'sample') {
      if (isProdFallbackBlocked()) {
        return res.status(503).json({
          status: VERDICTS.INTERNAL_JUDGE_ERROR,
          error: 'Database unavailable. Please try again later.',
        });
      }
      if (!problemId) {
        return res.status(400).json({ error: 'problemId is required for sample test run' });
      }
      const problem = await loadProblemById(problemId);
      if (!problem) return res.status(404).json({ error: 'Problem not found' });

      const sampleTestCases = getValidTestCases(problem.testCases).filter((tc) => !tc.isHidden);
      if (sampleTestCases.length === 0) {
        return res.status(422).json({
          mode: 'sample',
          judged: false,
          status: VERDICTS.JUDGING_UNAVAILABLE,
          error: 'No visible sample test cases are configured for this problem. Use Custom Input to run your code.',
          testsPassed: 0,
          totalTests: 0,
          runtime: UNAVAILABLE_METRIC,
          memory: UNAVAILABLE_METRIC,
          results: [],
        });
      }

      const sampleResults = [];
      let hadInfraFailure = false;

      for (const tc of sampleTestCases) {
        let execResult;
        try {
          execResult = await executionService.runCode(code, langConfig.id, tc.input || '');
        } catch (err) {
          hadInfraFailure = true;
          sampleResults.push({
            isHidden: false,
            input: tc.input || '',
            expected: tc.expectedOutput || '',
            actual: '',
            stderr: err.message || 'Execution provider unavailable',
            time: UNAVAILABLE_METRIC,
            memory: UNAVAILABLE_METRIC,
            passed: false,
            status: VERDICTS.INTERNAL_JUDGE_ERROR,
          });
          break;
        }

        const cmpMode = tc.comparisonMode || 'exact';
        const executedOk = execResult.statusId === 3;
        const outputMatch = executedOk && executionService.compareOutputs(execResult.stdout, tc.expectedOutput, cmpMode);
        const caseStatus = outputMatch
          ? VERDICTS.ACCEPTED
          : executedOk
            ? VERDICTS.WRONG_ANSWER
            : execResult.status;

        sampleResults.push({
          isHidden: false,
          input: tc.input || '',
          expected: tc.expectedOutput || '',
          actual: execResult.stdout || '',
          stderr: execResult.stderr || '',
          time: execResult.time || UNAVAILABLE_METRIC,
          memory: execResult.memory || UNAVAILABLE_METRIC,
          passed: outputMatch,
          status: caseStatus,
        });

        if (caseStatus === VERDICTS.COMPILATION_ERROR || caseStatus === VERDICTS.INTERNAL_JUDGE_ERROR) {
          if (caseStatus === VERDICTS.INTERNAL_JUDGE_ERROR) hadInfraFailure = true;
          break;
        }
      }

      const finalStatus = classifySubmissionVerdict(sampleResults, hadInfraFailure, sampleTestCases.length);
      const { runtime, memory } = aggregateMetrics(sampleResults);
      const stderr = pickSafeTopLevelError(sampleResults, finalStatus);
      const httpStatus = finalStatus === VERDICTS.INTERNAL_JUDGE_ERROR ? 503 : 200;

      return res.status(httpStatus).json({
        mode: 'sample',
        judged: false,
        notice: 'Sample run checks visible test cases only. Submit your code for full judging including hidden tests.',
        status: finalStatus,
        language: langConfig.id,
        languageLabel: langConfig.label,
        testsPassed: sampleResults.filter((r) => r.passed).length,
        totalTests: sampleTestCases.length,
        runtime,
        memory,
        stderr,
        results: sampleResults.map(sanitizeCaseResultForClient),
      });
    }

    // Custom input mode
    if (typeof stdin !== 'string') {
      return res.status(400).json({ error: 'Input (stdin) must be a string' });
    }
    if (Buffer.byteLength(stdin, 'utf8') > executionService.MAX_STDIN_BYTES) {
      return res.status(413).json({
        error: `Input too large (max ${Math.round(executionService.MAX_STDIN_BYTES / 1024)}KB)`,
      });
    }

    let execResult;
    try {
      execResult = await executionService.runCode(code, langConfig.id, stdin);
    } catch (err) {
      return res.status(err.statusCode || 503).json({
        mode: 'custom',
        judged: false,
        status: VERDICTS.INTERNAL_JUDGE_ERROR,
        error: err.message || 'Execution service temporarily unavailable',
        runtime: UNAVAILABLE_METRIC,
        memory: UNAVAILABLE_METRIC,
      });
    }

    const httpStatus = execResult.status === VERDICTS.INTERNAL_JUDGE_ERROR ? 503 : 200;
    return res.status(httpStatus).json({
      mode: 'custom',
      judged: false,
      notice: 'Custom input execution does not judge correctness or mark this problem as solved.',
      input: stdin,
      output: execResult.stdout || '',
      stdout: execResult.stdout || '',
      stderr: execResult.stderr || '',
      status: execResult.status,
      time: execResult.time || UNAVAILABLE_METRIC,
      memory: execResult.memory || UNAVAILABLE_METRIC,
      runtime: execResult.time || UNAVAILABLE_METRIC,
      language: langConfig.id,
      languageLabel: langConfig.label,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /execute/submit — Authoritative server-side judging against ALL required
 * public and hidden test cases.
 * - Requires authentication.
 * - Never trusts client-supplied test cases, expected outputs, or verdicts.
 * - Never returns Accepted when a problem has no valid test cases.
 * - Never leaks hidden test inputs, expected outputs, stdout, or stderr.
 */
router.post('/submit', protect, async (req, res, next) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({
        status: VERDICTS.INTERNAL_JUDGE_ERROR,
        error: 'Database unavailable. Please try again later.',
      });
    }

    const validated = validateCodeAndLanguage(req.body);
    if (validated.errorStatus) {
      return res.status(validated.errorStatus).json({ error: validated.errorMessage });
    }
    const { code, langConfig } = validated;
    const { problemId } = req.body || {};

    if (!problemId || typeof problemId !== 'string') {
      return res.status(400).json({ error: 'problemId is required' });
    }

    const problem = await loadProblemById(problemId);
    if (!problem) return res.status(404).json({ error: 'Problem not found' });

    // Retrieve EVERY valid public and hidden test case (including restricted HIDDEN_TESTS_PATH).
    const allTestCases = getValidTestCases(getAuthoritativeTestCases(problem));

    // NEVER accept code when a problem has no valid test cases configured.
    if (!hasValidTestCases(allTestCases)) {
      await recordJudgeIssue(problem._id || problemId, problem.title, 'no_valid_test_cases');
      return res.status(422).json({
        status: VERDICTS.JUDGING_UNAVAILABLE,
        judgeAvailable: false,
        error:
          'Automated judging is unavailable for this problem because no valid test cases are configured. This problem has been flagged for administrator review.',
        testsPassed: 0,
        totalTests: 0,
        publicTestsPassed: 0,
        publicTestsTotal: 0,
        hiddenTestsPassed: 0,
        hiddenTestsTotal: 0,
        runtime: UNAVAILABLE_METRIC,
        memory: UNAVAILABLE_METRIC,
        results: [],
      });
    }

    const userId = req.user.id;
    const publicTestsTotal = allTestCases.filter((t) => !t.isHidden).length;
    const hiddenTestsTotal = allTestCases.filter((t) => Boolean(t.isHidden)).length;
    const totalTests = allTestCases.length;

    // Persist initial submission record in Running state
    let submissionDoc = null;
    let submissionId = null;
    const startedAt = new Date();

    if (isDBConnected()) {
      submissionDoc = await Submission.create({
        userId,
        problemId: problem._id,
        problemTitle: problem.title,
        code,
        language: langConfig.label,
        status: VERDICTS.RUNNING,
        runtime: UNAVAILABLE_METRIC,
        memory: UNAVAILABLE_METRIC,
        testsPassed: 0,
        totalTests,
        publicTestsPassed: 0,
        publicTestsTotal,
        hiddenTestsPassed: 0,
        hiddenTestsTotal,
        executedAt: startedAt,
      });
      submissionId = submissionDoc._id;
    } else {
      const store = getFallbackStore();
      if (!Array.isArray(store.submissions)) store.submissions = [];
      submissionId = 'sub_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      submissionDoc = {
        _id: submissionId,
        userId,
        problemId: problem._id,
        problemTitle: problem.title,
        difficulty: problem.difficulty,
        code,
        language: langConfig.label,
        status: VERDICTS.RUNNING,
        runtime: UNAVAILABLE_METRIC,
        memory: UNAVAILABLE_METRIC,
        testsPassed: 0,
        totalTests,
        publicTestsPassed: 0,
        publicTestsTotal,
        hiddenTestsPassed: 0,
        hiddenTestsTotal,
        executedAt: startedAt.toISOString(),
        createdAt: startedAt.toISOString(),
      };
      store.submissions.unshift(submissionDoc);
      saveFallbackStore();
    }

    const internalResults = [];
    let hadInfraFailure = false;

    for (const tc of allTestCases) {
      let execResult;
      try {
        execResult = await executionService.runCode(code, langConfig.id, tc.input || '');
      } catch (err) {
        hadInfraFailure = true;
        internalResults.push({
          isHidden: Boolean(tc.isHidden),
          input: tc.input || '',
          expected: tc.expectedOutput || '',
          actual: '',
          stderr: err.message || 'Execution provider unavailable',
          time: UNAVAILABLE_METRIC,
          memory: UNAVAILABLE_METRIC,
          passed: false,
          status: VERDICTS.INTERNAL_JUDGE_ERROR,
        });
        break;
      }

      const mode = tc.comparisonMode || 'exact';
      const executedOk = execResult.statusId === 3;
      const outputMatch = executedOk && executionService.compareOutputs(execResult.stdout, tc.expectedOutput, mode);
      const caseStatus = outputMatch
        ? VERDICTS.ACCEPTED
        : executedOk
          ? VERDICTS.WRONG_ANSWER
          : execResult.status;

      internalResults.push({
        isHidden: Boolean(tc.isHidden),
        input: tc.input || '',
        expected: tc.expectedOutput || '',
        actual: execResult.stdout || '',
        stderr: execResult.stderr || '',
        time: execResult.time || UNAVAILABLE_METRIC,
        memory: execResult.memory || UNAVAILABLE_METRIC,
        passed: outputMatch,
        status: caseStatus,
      });

      // Short-circuit only on compilation or infrastructure errors
      if (caseStatus === VERDICTS.COMPILATION_ERROR || caseStatus === VERDICTS.INTERNAL_JUDGE_ERROR) {
        if (caseStatus === VERDICTS.INTERNAL_JUDGE_ERROR) hadInfraFailure = true;
        break;
      }
    }

    const finalStatus = classifySubmissionVerdict(internalResults, hadInfraFailure, totalTests);
    const testsPassed = internalResults.filter((r) => r.passed).length;
    const publicTestsPassed = internalResults.filter((r) => !r.isHidden && r.passed).length;
    const hiddenTestsPassed = internalResults.filter((r) => r.isHidden && r.passed).length;
    const { runtime, memory } = aggregateMetrics(internalResults);
    const safeStderr = pickSafeTopLevelError(internalResults, finalStatus);
    const executedAt = new Date();

    // Never expose hidden test inputs, expected outputs, raw stdout, or stderr
    const clientResults = internalResults.map(sanitizeCaseResultForClient);

    // Persist authoritative final verdict & honest metrics
    if (isDBConnected() && submissionDoc) {
      submissionDoc.status = finalStatus;
      submissionDoc.testsPassed = testsPassed;
      submissionDoc.totalTests = totalTests;
      submissionDoc.publicTestsPassed = publicTestsPassed;
      submissionDoc.publicTestsTotal = publicTestsTotal;
      submissionDoc.hiddenTestsPassed = hiddenTestsPassed;
      submissionDoc.hiddenTestsTotal = hiddenTestsTotal;
      submissionDoc.runtime = runtime;
      submissionDoc.memory = memory;
      submissionDoc.executedAt = executedAt;
      await submissionDoc.save();
    } else if (submissionDoc) {
      submissionDoc.status = finalStatus;
      submissionDoc.testsPassed = testsPassed;
      submissionDoc.totalTests = totalTests;
      submissionDoc.publicTestsPassed = publicTestsPassed;
      submissionDoc.publicTestsTotal = publicTestsTotal;
      submissionDoc.hiddenTestsPassed = hiddenTestsPassed;
      submissionDoc.hiddenTestsTotal = hiddenTestsTotal;
      submissionDoc.runtime = runtime;
      submissionDoc.memory = memory;
      submissionDoc.executedAt = executedAt.toISOString();
      saveFallbackStore();
    }

    // Award solved count, UTC streak, and badges ONLY on verified Accepted verdict
    // (never on Internal Judge Error, Judging Unavailable, or partial passes).
    let newBadges = [];
    if (finalStatus === VERDICTS.ACCEPTED) {
      if (isDBConnected()) {
        let userData = await UserData.findOne({ userId });
        if (!userData) userData = new UserData({ userId });
        const solvedSet = new Set((userData.solvedProblems || []).map((s) => s.toString()));
        if (!solvedSet.has(String(problem._id))) {
          userData.solvedProblems.push(problem._id);
          if (problem.difficulty === 'Easy') userData.easyCount = (userData.easyCount || 0) + 1;
          else if (problem.difficulty === 'Medium') userData.mediumCount = (userData.mediumCount || 0) + 1;
          else if (problem.difficulty === 'Hard') userData.hardCount = (userData.hardCount || 0) + 1;
        }
        updateStreakUTC(userData);
        newBadges = checkAndAwardBadges(userData);
        if (newBadges.length) userData.badges.push(...newBadges);
        await userData.save();
      } else {
        const store = getFallbackStore();
        if (!store.userData) store.userData = {};
        if (!store.userData[userId]) {
          store.userData[userId] = createEmptyUserData(userId);
        }
        const uData = store.userData[userId];
        const solvedSet = new Set((uData.solvedProblems || []).map((s) => String(s)));
        if (!solvedSet.has(String(problem._id))) {
          uData.solvedProblems.push(String(problem._id));
          if (problem.difficulty === 'Easy') uData.easyCount = (uData.easyCount || 0) + 1;
          else if (problem.difficulty === 'Medium') uData.mediumCount = (uData.mediumCount || 0) + 1;
          else if (problem.difficulty === 'Hard') uData.hardCount = (uData.hardCount || 0) + 1;
        }
        updateStreakUTC(uData);
        newBadges = checkAndAwardBadges(uData);
        if (newBadges.length) uData.badges.push(...newBadges);
        saveFallbackStore();
      }
    } else if (JUDGED_STATUSES.includes(finalStatus)) {
      // Auto-analyze verified failed submission into Mistake Memory & schedule Revision (non-blocking)
      try {
        const mistakeEntry = classifySubmissionMistake({
          _id: submissionId,
          problemId: problem._id,
          problemTitle: problem.title,
          language: langConfig.label,
          status: finalStatus,
          testsPassed,
          totalTests,
        });
        if (mistakeEntry) {
          const primaryTopic = (problem.tags && problem.tags[0]) || 'General';
          const dueAt = new Date();
          dueAt.setUTCHours(0, 0, 0, 0);
          dueAt.setUTCDate(dueAt.getUTCDate() + 1);
          if (isDBConnected()) {
            await MistakeRecord.create({ userId: String(userId), ...mistakeEntry });
            await RevisionItem.findOneAndUpdate(
              { userId: String(userId), sourceType: 'dsa', referenceId: String(problem._id) },
              {
                $setOnInsert: {
                  title: problem.title,
                  topic: primaryTopic,
                  intervalIndex: 0,
                  intervalDays: REVISION_INTERVALS[0],
                  dueAt,
                },
              },
              { upsert: true }
            );
          } else {
            const store = getFallbackStore();
            if (!Array.isArray(store.mistakeRecords)) store.mistakeRecords = [];
            store.mistakeRecords.unshift({
              _id: 'mst_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
              userId: String(userId),
              ...mistakeEntry,
              createdAt: new Date().toISOString(),
            });
            if (!Array.isArray(store.revisionItems)) store.revisionItems = [];
            const existsRev = store.revisionItems.find(
              (r) => String(r.userId) === String(userId) && r.sourceType === 'dsa' && String(r.referenceId) === String(problem._id)
            );
            if (!existsRev) {
              store.revisionItems.push({
                _id: 'rev_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                userId: String(userId),
                sourceType: 'dsa',
                referenceId: String(problem._id),
                title: problem.title,
                topic: primaryTopic,
                intervalIndex: 0,
                intervalDays: REVISION_INTERVALS[0],
                dueAt: dueAt.toISOString(),
                lastReviewedAt: null,
                lastRating: '',
                reviewCount: 0,
                mastery: 0,
                createdAt: new Date().toISOString(),
              });
            }
            saveFallbackStore();
          }
        }
      } catch (autoErr) {
        console.warn('Auto mistake analysis skipped:', autoErr.message);
      }
    }

    // Log learning activity (non-blocking)
    logLearningActivity(userId, 'dsa_submit', {
      referenceId: String(problem._id),
      topic: (problem.tags && problem.tags[0]) || 'General',
      metadata: { status: finalStatus, language: langConfig.id, testsPassed, totalTests },
    });

    const httpStatus = finalStatus === VERDICTS.INTERNAL_JUDGE_ERROR ? 503 : 200;
    return res.status(httpStatus).json({
      submissionId,
      status: finalStatus,
      language: langConfig.id,
      languageLabel: langConfig.label,
      testsPassed,
      totalTests,
      publicTestsPassed,
      publicTestsTotal,
      hiddenTestsPassed,
      hiddenTestsTotal,
      runtime,
      memory,
      executedAt: executedAt.toISOString(),
      stderr: safeStderr,
      results: clientResults,
      newBadges,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /execute/providers — Safe provider configuration & availability status
 * (never exposes API keys or credentials).
 */
router.get('/providers', async (req, res) => {
  const live = req.query.live === 'true';
  if (live) {
    const health = await executionService.checkProviderHealth();
    return res.json(health);
  }
  return res.json(executionService.getProviderStatus());
});

/**
 * GET /execute/queue — Live bounded judge queue telemetry.
 */
router.get('/queue', (req, res) => {
  return res.json(executionService.getQueueStatus());
});

/**
 * GET /execute/issues — Admin-only view of problems flagged with missing/invalid test cases.
 */
router.get('/issues', protect, adminOnly, async (req, res, next) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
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
    next(err);
  }
});

module.exports = router;
