const express = require('express');
const router = express.Router();
const { getProviderStatus } = require('../services/executionService');
const { getFallbackStore, saveFallbackStore, isDBConnected } = require('../db');
const { protect } = require('./auth');

/**
 * Contests route — honestly gates rated contests and competitive 1v1 battles
 * until an external execution provider and validated problem datasets are live.
 */
router.get('/', (req, res) => {
  const provider = getProviderStatus();
  const store = getFallbackStore();
  res.json({
    ratedContestsEnabled: false,
    battlesEnabled: false,
    gateReason:
      'Rated contests and 1v1 coding battles remain gated until a live sandboxed execution provider and validated test suites are active.',
    provider,
    contests: store.contests || [],
  });
});

router.post('/:contestId/register', protect, (req, res) => {
  const store = getFallbackStore();
  const contest = (store.contests || []).find((c) => c._id === req.params.contestId);
  if (!contest) return res.status(404).json({ error: 'Contest not found' });
  if (!Array.isArray(contest.registrants)) contest.registrants = [];
  const uid = String(req.user.id);
  if (!contest.registrants.includes(uid)) contest.registrants.push(uid);
  if (!isDBConnected()) saveFallbackStore();
  res.json({ registered: true, contestId: contest._id });
});

module.exports = router;
