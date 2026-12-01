'use strict';

const express = require('express');
const { z } = require('zod');
const { protect } = require('../middleware/auth');
const RevisionSchedule = require('../models/RevisionSchedule');

const router = express.Router();

// ── GET /api/revision/due ──
// Returns all problems due for review (nextReviewDate <= now), sorted oldest first.
router.get('/due', protect, async (req, res) => {
  try {
    const now = new Date();
    const due = await RevisionSchedule.find({
      userId: req.user.id,
      nextReviewDate: { $lte: now },
    })
      .populate('problemId', 'title difficulty tags')
      .sort({ nextReviewDate: 1 });
    res.json(due);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch due problems' });
  }
});

// ── POST /api/revision/result/:problemId ──
// Record a review result and update SM-2 schedule.
router.post('/result/:problemId', protect, async (req, res) => {
  const schema = z.object({ result: z.enum(['again', 'hard', 'good', 'easy']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid result value', details: parsed.error.issues });
  }

  const { result } = parsed.data;

  try {
    let doc = await RevisionSchedule.findOne({
      userId: req.user.id,
      problemId: req.params.problemId,
    });

    if (!doc) {
      doc = new RevisionSchedule({
        userId: req.user.id,
        problemId: req.params.problemId,
      });
    }

    // SM-2 algorithm
    let { interval, easeFactor: ef, repetitions } = doc;

    if (result === 'again') {
      interval = 1;
      ef = Math.max(1.3, ef - 0.2);
      repetitions = 0;
    } else if (result === 'hard') {
      interval = Math.max(1, Math.round(interval * 1.2));
      ef = Math.max(1.3, ef - 0.15);
      repetitions++;
    } else if (result === 'good') {
      interval = repetitions === 0 ? 1 : repetitions === 1 ? 6 : Math.round(interval * ef);
      repetitions++;
    } else if (result === 'easy') {
      interval = repetitions === 0 ? 4 : Math.round(interval * ef * 1.3);
      ef = Math.min(2.65, ef + 0.15);
      repetitions++;
    }

    doc.interval       = interval;
    doc.easeFactor     = ef;
    doc.repetitions    = repetitions;
    doc.lastResult     = result;
    doc.nextReviewDate = new Date(Date.now() + interval * 24 * 60 * 60 * 1000);

    await doc.save();

    res.json({
      nextReviewDate: doc.nextReviewDate,
      interval:       doc.interval,
      easeFactor:     doc.easeFactor,
      repetitions:    doc.repetitions,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to record result' });
  }
});

// ── POST /api/revision/add/:problemId ──
// Add a problem to the revision queue (idempotent — won't duplicate).
router.post('/add/:problemId', protect, async (req, res) => {
  try {
    const existing = await RevisionSchedule.findOne({
      userId: req.user.id,
      problemId: req.params.problemId,
    });

    if (existing) {
      return res.json({ added: false, message: 'already in queue' });
    }

    await RevisionSchedule.create({
      userId: req.user.id,
      problemId: req.params.problemId,
    });

    res.json({ added: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add to revision queue' });
  }
});

// ── GET /api/revision/stats ──
// Returns total, dueToday, and reviewedToday counts.
router.get('/stats', protect, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [total, dueToday, reviewedToday] = await Promise.all([
      RevisionSchedule.countDocuments({ userId: req.user.id }),
      RevisionSchedule.countDocuments({ userId: req.user.id, nextReviewDate: { $lte: new Date() } }),
      RevisionSchedule.countDocuments({
        userId: req.user.id,
        lastResult: { $ne: null },
        updatedAt: { $gte: today },
      }),
    ]);

    res.json({ total, dueToday, reviewedToday });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

module.exports = { router };
