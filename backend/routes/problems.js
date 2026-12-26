const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { z } = require('zod');

const Problem = require('../models/Problem');
const { isDBConnected, isProdFallbackBlocked, getFallbackStore, saveFallbackStore } = require('../db');
const { protect, adminOnly } = require('./auth');
const { sanitizeProblem, escapeRegex, isValidObjectId } = require('../utils/sanitize');

const createProblemSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().min(5).max(15000),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  tags: z.array(z.string().trim().max(60)).max(15).optional().default([]),
  source: z.string().trim().max(60).optional().default('NexQode'),
  constraints: z.string().max(4000).optional(),
  timeComplexity: z.string().max(60).optional(),
  spaceComplexity: z.string().max(60).optional(),
  examples: z.array(z.any()).max(20).optional(),
  sampleTestCases: z.array(z.any()).max(20).optional(),
  hiddenTestCases: z.array(z.any()).max(100).optional(),
  testCases: z.array(z.any()).max(100).optional(),
  starterCode: z.record(z.string(), z.string().max(10000)).optional(),
}).strict();

// ── GET /problems — paginated list ────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
    const { page = 1, limit = 20, difficulty, tag, source, search } = req.query;
    const pageNum  = Math.max(1, parseInt(page) || 1);
    const limitNum = limit === 'all' ? 2000 : Math.min(2000, Math.max(1, parseInt(limit) || 20));
    const skip     = (pageNum - 1) * limitNum;

    if (isDBConnected()) {
      const filter = {};
      if (search && typeof search === 'string') {
        filter.title = { $regex: escapeRegex(search.trim()), $options: 'i' };
      }
      if (difficulty && difficulty !== 'All') filter.difficulty = difficulty;
      if (tag        && tag        !== 'All') filter.tags       = { $in: [tag] };
      if (source     && source     !== 'All') filter.source     = source;

      // Keep testCases.isHidden in projection so sanitizeProblem filters out hidden tests accurately!
      const [problems, total] = await Promise.all([
        Problem.find(filter, { solution: 0, solutions: 0, hiddenTestCases: 0, referenceSolution: 0 })
          .sort({ createdAt: 1 }).skip(skip).limit(limitNum).lean(),
        Problem.countDocuments(filter),
      ]);
      const sanitized = problems.map(sanitizeProblem);
      return res.json({ problems: sanitized, total, page: pageNum, pages: Math.ceil(total / limitNum) });
    }

    // Fallback: in-memory filter + slice
    const store = getFallbackStore();
    let result = store.problems || [];
    if (search)     result = result.filter(p => p.title?.toLowerCase().includes(search.toLowerCase()));
    if (difficulty && difficulty !== 'All') result = result.filter(p => p.difficulty === difficulty);
    if (tag        && tag        !== 'All') result = result.filter(p => p.tags?.includes(tag));
    if (source     && source     !== 'All') result = result.filter(p => p.source?.toLowerCase() === source.toLowerCase());
    const total = result.length;
    const paged = result.slice(skip, skip + limitNum).map(sanitizeProblem);
    res.json({ problems: paged, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (err) {
    res.status(500).json({ error: 'Error fetching problems' });
  }
});

// ── GET /problems/summary ─────────────────────────────────────────────────────
router.get('/summary', async (req, res) => {
  try {
    let list = [];
    if (isDBConnected()) {
      // Only fetch public metadata — no solutions, no hidden test cases
      list = await Problem.find({}, 'title difficulty tags source timeComplexity spaceComplexity')
        .sort({ createdAt: 1 })
        .lean();
    } else {
      const store = getFallbackStore();
      list = (store.problems || []).map(p => ({
        _id: p._id,
        title: p.title,
        difficulty: p.difficulty,
        tags: p.tags || [],
        source: p.source || 'LeetCode',
        timeComplexity: p.timeComplexity || 'O(n)',
        spaceComplexity: p.spaceComplexity || 'O(1)',
      }));
    }

    const difficultyCounts = { Easy: 0, Medium: 0, Hard: 0 };
    const tagCounts = {};
    const sourceCounts = {};

    for (const p of list) {
      if (difficultyCounts[p.difficulty] !== undefined) {
        difficultyCounts[p.difficulty]++;
      }
      for (const tag of p.tags || []) {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      }
      const src = p.source || 'LeetCode';
      sourceCounts[src] = (sourceCounts[src] || 0) + 1;
    }

    const preferredTitles = [
      'Two Sum', 'Valid Anagram', 'Maximum Subarray',
      'Group Anagrams', 'Binary Search', 'Merge Intervals',
      'Course Schedule', 'Coin Change',
    ];
    const picked = [];
    const pickedIds = new Set();

    for (const title of preferredTitles) {
      const match = list.find(p => p.title?.toLowerCase() === title.toLowerCase());
      if (match && !pickedIds.has(String(match._id))) {
        picked.push(match);
        pickedIds.add(String(match._id));
      }
    }
    for (const p of list) {
      if (picked.length >= 8) break;
      if (!pickedIds.has(String(p._id))) {
        picked.push(p);
        pickedIds.add(String(p._id));
      }
    }

    res.json({ total: list.length, difficultyCounts, tagCounts, sourceCounts, popularProblems: picked });
  } catch (err) {
    res.status(500).json({ error: 'Error building problem summary' });
  }
});

// ── GET /problems/search ──────────────────────────────────────────────────────
router.get('/search', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
    const { q = '', difficulty, tag, source } = req.query;
    if (isDBConnected()) {
      const filter = {};
      if (q && typeof q === 'string') {
        filter.title = { $regex: escapeRegex(q.trim()), $options: 'i' };
      }
      if (difficulty && difficulty !== 'All') filter.difficulty = difficulty;
      if (tag && tag !== 'All') filter.tags = { $in: [tag] };
      if (source && source !== 'All') filter.source = source;
      const problems = await Problem.find(filter, { solution: 0, solutions: 0, hiddenTestCases: 0, referenceSolution: 0 }).limit(100).lean();
      return res.json(problems.map(sanitizeProblem));
    }

    const store = getFallbackStore();
    let result = store.problems || [];
    const lower = String(q).toLowerCase();
    if (q) result = result.filter(p => p.title.toLowerCase().includes(lower) || p.description?.toLowerCase().includes(lower));
    if (difficulty && difficulty !== 'All') result = result.filter(p => p.difficulty === difficulty);
    if (tag && tag !== 'All') result = result.filter(p => p.tags?.includes(tag));
    if (source && source !== 'All') result = result.filter(p => p.source === source);
    res.json(result.slice(0, 100).map(sanitizeProblem));
  } catch (err) {
    res.status(500).json({ error: 'Search failed' });
  }
});

// ── GET /problems/:id — single problem (public, solutions & hidden tests stripped) ─
router.get('/:id', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
    const { id } = req.params;
    if (isDBConnected()) {
      if (!isValidObjectId(id)) {
        return res.status(404).json({ message: 'Problem not found' });
      }
      const problem = await Problem.findById(id, { solution: 0, solutions: 0, hiddenTestCases: 0, referenceSolution: 0 }).lean();
      if (!problem) return res.status(404).json({ message: 'Problem not found' });
      return res.json(sanitizeProblem(problem));
    }
    const store = getFallbackStore();
    const problem = (store.problems || []).find(
      p => p._id.toString() === id.toString() || p.title?.toLowerCase() === id.toLowerCase()
    );
    if (!problem) return res.status(404).json({ message: 'Problem not found' });
    res.json(sanitizeProblem(problem));
  } catch (err) {
    res.status(500).json({ error: 'Error fetching problem' });
  }
});

// ── POST /problems — admin only create ────────────────────────────────────────
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
    const parsed = createProblemSchema.safeParse(req.body);
    if (!parsed.success) {
      const issues = parsed.error.issues || parsed.error.errors || [];
      return res.status(400).json({
        error: 'Validation failed',
        details: issues.map((e) => ({ field: (e.path || []).join('.'), message: e.message })),
      });
    }
    const data = parsed.data;
    if (isDBConnected()) {
      const problem = new Problem(data);
      await problem.save();
      return res.status(201).json(sanitizeProblem(problem));
    }
    const store = getFallbackStore();
    const newProb = { ...data, _id: 'prob_' + (store.problems.length + 1), createdAt: new Date().toISOString() };
    store.problems.push(newProb);
    saveFallbackStore();
    res.status(201).json(sanitizeProblem(newProb));
  } catch (err) {
    res.status(500).json({ error: 'Error creating problem' });
  }
});

module.exports = router;
