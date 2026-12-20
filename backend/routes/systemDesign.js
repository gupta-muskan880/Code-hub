const express = require('express');
const router = express.Router();
const { SYSTEM_DESIGN_TOPICS } = require('../data/systemDesignBank');
const { protect } = require('./auth');
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { RoadmapProgress } = require('../models/PlatformModels');
const { assertDbOrDevFallback, ensureArray, makeFallbackId, logLearningActivity } = require('../repositories/store');

const SD_ROADMAP_ID = 'system_design_lab';

router.get('/topics', (req, res) => {
  res.json({ topics: SYSTEM_DESIGN_TOPICS, total: SYSTEM_DESIGN_TOPICS.length });
});

router.get('/progress', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  const userId = String(req.user.id);
  const prog = isDBConnected()
    ? await RoadmapProgress.findOne({ userId, roadmapId: SD_ROADMAP_ID }).lean()
    : ensureArray(getFallbackStore(), 'roadmapProgress').find(
        (r) => String(r.userId) === userId && r.roadmapId === SD_ROADMAP_ID
      );
  res.json({
    completedTopics: prog?.completedTopics || [],
    bookmarkedTopics: prog?.bookmarkedTopics || [],
  });
});

router.post('/progress/:topicId/toggle', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  const topicId = String(req.params.topicId);
  if (!SYSTEM_DESIGN_TOPICS.some((t) => t.id === topicId)) {
    return res.status(404).json({ error: 'System design topic not found' });
  }
  const userId = String(req.user.id);
  let completedTopics = [];

  if (isDBConnected()) {
    let prog = await RoadmapProgress.findOne({ userId, roadmapId: SD_ROADMAP_ID });
    if (!prog) prog = new RoadmapProgress({ userId, roadmapId: SD_ROADMAP_ID, completedTopics: [] });
    const set = new Set(prog.completedTopics || []);
    if (set.has(topicId)) set.delete(topicId);
    else set.add(topicId);
    prog.completedTopics = [...set];
    prog.lastTopicId = topicId;
    await prog.save();
    completedTopics = prog.completedTopics;
  } else {
    const store = getFallbackStore();
    const list = ensureArray(store, 'roadmapProgress');
    let prog = list.find((r) => String(r.userId) === userId && r.roadmapId === SD_ROADMAP_ID);
    if (!prog) {
      prog = { _id: makeFallbackId('rmp'), userId, roadmapId: SD_ROADMAP_ID, completedTopics: [], bookmarkedTopics: [] };
      list.push(prog);
    }
    const set = new Set(prog.completedTopics || []);
    if (set.has(topicId)) set.delete(topicId);
    else set.add(topicId);
    prog.completedTopics = [...set];
    prog.lastTopicId = topicId;
    saveFallbackStore();
    completedTopics = prog.completedTopics;
  }

  logLearningActivity(userId, 'system_design', { referenceId: topicId, topic: topicId });
  res.json({ completedTopics });
});

module.exports = router;
