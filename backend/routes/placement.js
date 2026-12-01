const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const UserData = require('../models/UserData');
const Problem = require('../models/Problem');
const { Submission } = require('./execute');

// GET /api/placement/readiness — returns placement readiness score for logged-in user
router.get('/readiness', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const userData = await UserData.findOne({ userId });

    if (!userData) {
      return res.json({
        readinessScore: 0,
        readinessLevel: 'Beginner',
        totalSolved: 0,
        easyCount: 0,
        mediumCount: 0,
        hardCount: 0,
        streak: 0,
        acceptanceRate: 0,
        consistencyScore: 0,
        topicCoverage: {
          Array: 0,
          Tree: 0,
          Graph: 0,
          'Dynamic Programming': 0,
          'Binary Search': 0,
          String: 0,
          Stack: 0,
          'Linked List': 0,
        },
      });
    }

    // Basic counts
    const totalSolved = userData.solvedProblems.length;
    const streak = userData.streak || 0;

    // Difficulty breakdown
    const [easyCount, mediumCount, hardCount] = await Promise.all([
      Problem.countDocuments({ _id: { $in: userData.solvedProblems }, difficulty: 'Easy' }),
      Problem.countDocuments({ _id: { $in: userData.solvedProblems }, difficulty: 'Medium' }),
      Problem.countDocuments({ _id: { $in: userData.solvedProblems }, difficulty: 'Hard' }),
    ]);

    // Acceptance rate
    const [totalSubs, acceptedSubs] = await Promise.all([
      Submission.countDocuments({ userId }),
      Submission.countDocuments({ userId, verdict: 'Accepted' }),
    ]);
    const acceptanceRate = totalSubs > 0 ? Math.round((acceptedSubs / totalSubs) * 100) : 0;

    // Topic coverage
    const TOPICS = ['Array', 'Tree', 'Graph', 'Dynamic Programming', 'Binary Search', 'String', 'Stack', 'Linked List'];
    const topicCoverage = {};
    await Promise.all(TOPICS.map(async topic => {
      topicCoverage[topic] = await Problem.countDocuments({
        _id: { $in: userData.solvedProblems },
        tags: topic,
      });
    }));

    // Consistency score (active days in last 14 days)
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
    const dailySubs = await Submission.aggregate([
      { $match: { userId, createdAt: { $gte: fourteenDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } } } },
    ]);
    const consistencyScore = Math.round((dailySubs.length / 14) * 100);

    // Readiness score formula
    let score = 0;
    score += (Math.min(totalSolved, 100) / 100) * 30;
    score += (Math.min(hardCount, 20) / 20) * 20;
    score += (Math.min(streak, 30) / 30) * 15;
    score += (acceptanceRate / 100) * 20;
    score += (consistencyScore / 100) * 15;
    const readinessScore = Math.min(100, Math.round(score));

    // Level label
    let readinessLevel;
    if (readinessScore < 30) readinessLevel = 'Beginner';
    else if (readinessScore < 50) readinessLevel = 'Learning';
    else if (readinessScore < 70) readinessLevel = 'Developing';
    else if (readinessScore < 85) readinessLevel = 'Interview-Ready';
    else readinessLevel = 'Placement-Ready';

    res.json({
      readinessScore,
      readinessLevel,
      totalSolved,
      easyCount,
      mediumCount,
      hardCount,
      streak,
      acceptanceRate,
      consistencyScore,
      topicCoverage,
    });
  } catch (err) {
    res.status(500).json({ error: 'Readiness unavailable' });
  }
});

module.exports = { router };
