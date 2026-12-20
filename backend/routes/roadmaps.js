const express = require('express');
const router = express.Router();
const { protect } = require('./auth');
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { RoadmapProgress } = require('../models/PlatformModels');
const { assertDbOrDevFallback, ensureArray, makeFallbackId, logLearningActivity } = require('../repositories/store');

const CURATED_ROADMAPS = [
  {
    id: 'swe_foundation',
    title: 'Software Engineer (DSA + CS Core)',
    category: 'Role Track',
    label: 'Curated recommendation (not affiliated with any employer)',
    phases: [
      { name: 'Foundations', topics: ['Arrays', 'Strings', 'Hashing', 'Two Pointers', 'Sliding Window', 'Prefix Sum'] },
      { name: 'Core Structures', topics: ['Binary Search', 'Linked Lists', 'Stack', 'Queue', 'Recursion', 'Trees'] },
      { name: 'Advanced Patterns', topics: ['BST', 'Heap', 'Graphs', 'Greedy', 'Dynamic Programming', 'Trie', 'Union Find', 'Bit Manipulation'] },
    ],
  },
  {
    id: 'product_based',
    title: 'Product-Based Company Pattern Prep',
    category: 'Company Pattern',
    label: 'Inspired by publicly documented interview patterns — not official company sheets',
    phases: [
      { name: 'Problem-Solving Core', topics: ['Hashing', 'Sliding Window', 'Two Pointers', 'Binary Search'] },
      { name: 'Graph & DP Depth', topics: ['Trees', 'Graphs', 'Dynamic Programming', 'Backtracking'] },
      { name: 'System & SQL Round', topics: ['System Design', 'SQL Window Functions', 'OS Concurrency', 'DBMS Indexing'] },
    ],
  },
  {
    id: 'service_based',
    title: 'Service-Based & Campus Placement Track',
    category: 'Company Pattern',
    label: 'Curated placement foundation track',
    phases: [
      { name: 'Aptitude & Reasoning', topics: ['Percentage', 'Ratio', 'Probability', 'Number Series', 'Verbal Ability'] },
      { name: 'Coding Essentials', topics: ['Arrays', 'Strings', 'Hashing', 'Sorting', 'Recursion'] },
      { name: 'Core CS & SQL', topics: ['DBMS', 'OOP', 'OS', 'CN', 'SQL JOINs'] },
    ],
  },
  {
    id: 'fullstack_dev',
    title: 'Full-Stack Developer Track',
    category: 'Role Track',
    label: 'Curated role preparation roadmap',
    phases: [
      { name: 'Web & UI', topics: ['HTML Semantics', 'CSS Layout', 'JavaScript Event Loop', 'React State'] },
      { name: 'Backend & APIs', topics: ['REST APIs', 'Authentication', 'SQL & MongoDB', 'Rate Limiting'] },
      { name: 'Cloud & Scale', topics: ['Docker', 'CI/CD', 'Caching', 'System Design'] },
    ],
  },
  {
    id: 'backend_dev',
    title: 'Backend Developer Track',
    category: 'Role Track',
    label: 'Curated role preparation roadmap',
    phases: [
      { name: 'Data & SQL', topics: ['SQL CTEs', 'Indexing', 'Replication', 'Sharding'] },
      { name: 'API & Security', topics: ['REST APIs', 'OAuth & JWT', 'RBAC', 'Observability'] },
      { name: 'Distributed Systems', topics: ['Load Balancing', 'Message Queues', 'Rate Limiting', 'CAP Theorem'] },
    ],
  },
  {
    id: 'data_analyst',
    title: 'Data Analyst Track',
    category: 'Role Track',
    label: 'Curated role preparation roadmap',
    phases: [
      { name: 'SQL Mastery', topics: ['SELECT & WHERE', 'JOINs', 'GROUP BY & HAVING', 'Window Functions'] },
      { name: 'Analytics Math', topics: ['Probability', 'Percentage', 'Data Interpretation', 'Average'] },
      { name: 'Scripting & Prep', topics: ['Python Basics', 'Arrays & Strings', 'Case Studies'] },
    ],
  },
  {
    id: 'startup_track',
    title: 'Startup Engineering Track',
    category: 'Company Pattern',
    label: 'Curated practical engineering roadmap',
    phases: [
      { name: 'Build Fast & Clean', topics: ['REST APIs', 'SQL Schema Design', 'Auth & Security', 'Git Workflows'] },
      { name: 'Pragmatic DSA', topics: ['Arrays', 'Hashing', 'Sliding Window', 'Graphs'] },
      { name: 'Operate in Prod', topics: ['Docker', 'CI/CD', 'Monitoring', 'Caching'] },
    ],
  },
];

router.get('/', (req, res) => {
  res.json({ roadmaps: CURATED_ROADMAPS });
});

router.get('/progress/me', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  const userId = String(req.user.id);
  const rows = isDBConnected()
    ? await RoadmapProgress.find({ userId }).lean()
    : ensureArray(getFallbackStore(), 'roadmapProgress').filter((r) => String(r.userId) === userId);
  const map = {};
  for (const r of rows) {
    map[r.roadmapId] = {
      completedTopics: r.completedTopics || [],
      bookmarkedTopics: r.bookmarkedTopics || [],
      lastTopicId: r.lastTopicId || '',
    };
  }
  res.json({ progress: map });
});

router.post('/:roadmapId/toggle', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  const roadmapId = String(req.params.roadmapId);
  const { topic, field = 'completedTopics' } = req.body || {};
  if (!topic || typeof topic !== 'string') return res.status(400).json({ error: 'topic is required' });
  if (!['completedTopics', 'bookmarkedTopics'].includes(field)) {
    return res.status(400).json({ error: 'Invalid field' });
  }
  const userId = String(req.user.id);
  let updated;

  if (isDBConnected()) {
    let prog = await RoadmapProgress.findOne({ userId, roadmapId });
    if (!prog) prog = new RoadmapProgress({ userId, roadmapId, completedTopics: [], bookmarkedTopics: [] });
    const set = new Set(prog[field] || []);
    if (set.has(topic)) set.delete(topic);
    else set.add(topic);
    prog[field] = [...set];
    prog.lastTopicId = topic;
    await prog.save();
    updated = prog.toObject();
  } else {
    const store = getFallbackStore();
    const list = ensureArray(store, 'roadmapProgress');
    let prog = list.find((r) => String(r.userId) === userId && r.roadmapId === roadmapId);
    if (!prog) {
      prog = { _id: makeFallbackId('rmp'), userId, roadmapId, completedTopics: [], bookmarkedTopics: [], lastTopicId: '' };
      list.push(prog);
    }
    const set = new Set(prog[field] || []);
    if (set.has(topic)) set.delete(topic);
    else set.add(topic);
    prog[field] = [...set];
    prog.lastTopicId = topic;
    saveFallbackStore();
    updated = prog;
  }

  logLearningActivity(userId, 'roadmap', { referenceId: roadmapId, topic });
  res.json({ progress: updated });
});

module.exports = router;
