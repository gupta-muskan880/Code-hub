const express = require('express');
const router = express.Router();
const { runCode } = require('../services/executionService');
const Problem = require('../models/Problem');
const Submission = require('../models/Submission');
const UserData = require('../models/UserData');
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { protect } = require('./auth');

router.post('/submit', protect, async (req, res, next) => {
  try {
    const { code, language = 'JavaScript', problemId } = req.body;
    if (!code?.trim()) return res.status(400).json({ error: 'Code required' });
    if (code.length > 50000) return res.status(413).json({ error: 'Code too large' });

    let problem = null;
    if (isDBConnected()) {
      problem = await Problem.findById(problemId);
    } else {
      const store = getFallbackStore();
      problem = store.problems.find(p => p._id.toString() === problemId?.toString());
    }
    if (!problem) return res.status(404).json({ error: 'Problem not found' });

    const testCases = problem.testCases || [];
    let results = [];
    let allPassed = true;

    if (testCases.length > 0) {
      for (const tc of testCases.filter(t => !t.isHidden).slice(0, 5)) {
        const result = await runCode(code, language, tc.input || '');
        const actual = (result.stdout || '').trim();
        const expected = (tc.expectedOutput || '').trim();
        const passed = actual === expected && result.statusId === 3;
        if (!passed) allPassed = false;
        results.push({ input: tc.input, expected, actual, passed, status: result.status });
      }
    } else {
      // No test cases - just run code
      const result = await runCode(code, language, '');
      allPassed = result.statusId === 3;
      results.push({ input: '', expected: '', actual: result.stdout || '', passed: allPassed, status: result.status });
    }

    const finalStatus = allPassed
      ? 'Accepted'
      : (results.some(r => r.status === 'Compilation Error')
          ? 'Compilation Error'
          : results.some(r => r.status === 'Time Limit Exceeded')
            ? 'Time Limit Exceeded'
            : 'Wrong Answer');

    // Save submission
    const userId = req.user.id;
    if (isDBConnected()) {
      await Submission.create({
        userId,
        problemId,
        problemTitle: problem.title,
        code,
        language,
        status: finalStatus,
        testsPassed: results.filter(r => r.passed).length,
        totalTests: results.length,
      });
    } else {
      const store = getFallbackStore();
      if (!store.submissions) store.submissions = [];
      store.submissions.unshift({
        _id: 'sub_' + Date.now(),
        userId,
        problemId,
        problemTitle: problem.title,
        code,
        language,
        status: finalStatus,
        testsPassed: results.filter(r => r.passed).length,
        totalTests: results.length,
        createdAt: new Date().toISOString(),
      });
      saveFallbackStore();
    }

    // Award solve if accepted
    let newBadges = [];
    if (allPassed) {
      if (isDBConnected()) {
        let userData = await UserData.findOne({ userId });
        if (!userData) userData = new UserData({ userId });
        if (!userData.solvedProblems.map(s => s.toString()).includes(problemId.toString())) {
          userData.solvedProblems.push(problemId);
          const diff = problem.difficulty;
          if (diff === 'Easy') userData.easyCount++;
          else if (diff === 'Medium') userData.mediumCount++;
          else if (diff === 'Hard') userData.hardCount++;
        }
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const last = userData.lastSolvedDate ? new Date(userData.lastSolvedDate) : null;
        if (last) last.setHours(0, 0, 0, 0);
        const diffDays = last ? (today - last) / 86400000 : null;
        if (!last || diffDays > 1) userData.streak = 1;
        else if (diffDays === 1) userData.streak++;
        userData.lastSolvedDate = new Date();
        await userData.save();
      }
    }

    res.json({
      status: finalStatus,
      testsPassed: results.filter(r => r.passed).length,
      totalTests: results.length,
      results,
      newBadges,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
