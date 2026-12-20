const express = require('express');
const router = express.Router();
const { getProviderStatus } = require('../services/executionService');
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { Contest, ContestRegistration } = require('../models/PlatformModels');
const { protect, adminOnly } = require('./auth');
const { assertDbOrDevFallback, ensureArray, makeFallbackId } = require('../repositories/store');
const { isValidObjectId } = require('../utils/sanitize');

/**
 * Contests route — honestly gates rated contests and competitive 1v1 battles
 * until an external execution provider and validated problem datasets are live.
 * Uses MongoDB Contest & ContestRegistration models when connected.
 */
router.get('/', async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const provider = getProviderStatus();
    const liveJudgeReady = Boolean(provider.piston?.isCustomInstance || provider.piston?.hasAuthToken || provider.judge0?.configured);
    const contests = isDBConnected()
      ? await Contest.find({}).sort({ startsAt: -1 }).limit(100).lean()
      : [...ensureArray(getFallbackStore(), 'contests')];

    res.json({
      ratedContestsEnabled: false,
      battlesEnabled: false,
      liveJudgeConfigured: liveJudgeReady,
      gateReason:
        'Rated contests and 1v1 coding battles remain gated until a live sandboxed execution provider and validated test suites are actively verified.',
      provider,
      contests,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load contests' });
  }
});

router.post('/', protect, adminOnly, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const { title, description = '', startsAt, endsAt, durationMinutes = 90, problemIds = [] } = req.body || {};
    if (!title || !startsAt || !endsAt) {
      return res.status(400).json({ error: 'title, startsAt, and endsAt are required' });
    }
    const doc = {
      title: String(title).trim().slice(0, 160),
      description: String(description).slice(0, 2000),
      startsAt: new Date(startsAt),
      endsAt: new Date(endsAt),
      durationMinutes: Math.max(15, Math.min(360, Number(durationMinutes) || 90)),
      problemIds: Array.isArray(problemIds) ? problemIds.map(String).slice(0, 20) : [],
      rated: false,
      status: 'scheduled',
      createdBy: String(req.user.id),
    };
    if (isDBConnected()) {
      const contest = await Contest.create(doc);
      return res.status(201).json({ contest });
    }
    const store = getFallbackStore();
    const list = ensureArray(store, 'contests');
    const contest = {
      _id: makeFallbackId('cnt'),
      ...doc,
      startsAt: doc.startsAt.toISOString(),
      endsAt: doc.endsAt.toISOString(),
      registrants: [],
      createdAt: new Date().toISOString(),
    };
    list.unshift(contest);
    saveFallbackStore();
    res.status(201).json({ contest });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create contest' });
  }
});

router.post('/:contestId/register', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const contestId = String(req.params.contestId);
    const uid = String(req.user.id);
    if (isDBConnected()) {
      if (!isValidObjectId(contestId)) return res.status(404).json({ error: 'Contest not found' });
      const contest = await Contest.findById(contestId);
      if (!contest) return res.status(404).json({ error: 'Contest not found' });
      await ContestRegistration.findOneAndUpdate(
        { contestId, userId: uid },
        { $setOnInsert: { registeredAt: new Date() } },
        { upsert: true, new: true }
      );
      return res.json({ registered: true, contestId });
    }

    const store = getFallbackStore();
    const contest = ensureArray(store, 'contests').find((c) => String(c._id) === contestId);
    if (!contest) return res.status(404).json({ error: 'Contest not found' });
    if (!Array.isArray(contest.registrants)) contest.registrants = [];
    if (!contest.registrants.includes(uid)) contest.registrants.push(uid);
    const regs = ensureArray(store, 'contestRegistrations');
    if (!regs.some((r) => r.contestId === contestId && r.userId === uid)) {
      regs.push({ _id: makeFallbackId('creg'), contestId, userId: uid, registeredAt: new Date().toISOString() });
    }
    saveFallbackStore();
    res.json({ registered: true, contestId });
  } catch (err) {
    res.status(500).json({ error: 'Failed to register for contest' });
  }
});

module.exports = router;
