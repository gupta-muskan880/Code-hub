const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const Problem = require('../models/Problem');
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { protect, adminOnly } = require('./auth');

// ── Helper: strip sensitive fields before sending to public clients ────────────
// Hidden test cases, reference solutions, and editorial approach are never sent
// through public GET routes. They are only used server-side by the judge.
function sanitizeProblem(p) {
  if (!p) return p;
  // If it's a Mongoose document, convert to plain object first
  const obj = typeof p.toObject === 'function' ? p.toObject() : { ...p };

  // Remove reference solutions
  delete obj.solution;
  delete obj.solutions;

  // Remove hidden test cases — only keep public ones for display
  if (Array.isArray(obj.testCases)) {
    obj.testCases = obj.testCases.filter(tc => !tc.isHidden);
  }

  return obj;
}

// ── GET /problems — paginated list ────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, difficulty, tag, source, search } = req.query;
    const pageNum  = Math.max(1, parseInt(page) || 1);
    const limitNum = limit === 'all' ? 2000 : Math.min(2000, parseInt(limit) || 20);
    const skip     = (pageNum - 1) * limitNum;

    if (isDBConnected()) {
      const filter = {};
      if (search)     filter.title      = { $regex: search, $options: 'i' };
      if (difficulty && difficulty !== 'All') filter.difficulty = difficulty;
      if (tag        && tag        !== 'All') filter.tags       = { $in: [tag] };
      if (source     && source     !== 'All') filter.source     = source;

      // Explicitly exclude reference solutions from list queries
      const [problems, total] = await Promise.all([
        Problem.find(filter, { solution: 0, solutions: 0, 'testCases.isHidden': 0 })
          .sort({ createdAt: 1 }).skip(skip).limit(limitNum).lean(),
        Problem.countDocuments(filter),
      ]);
      // Filter out hidden test cases
      const sanitized = problems.map(p => ({
        ...p,
        testCases: (p.testCases || []).filter(tc => !tc.isHidden),
      }));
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
    res.status(500).json({ error: 'Error fetching problems', details: err.message });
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
    res.status(500).json({ error: 'Error building problem summary', details: err.message });
  }
});

// ── GET /problems/search ──────────────────────────────────────────────────────
router.get('/search', async (req, res) => {
  try {
    const { q = '', difficulty, tag, source } = req.query;
    if (isDBConnected()) {
      const filter = {};
      if (q) filter.title = { $regex: q, $options: 'i' };
      if (difficulty && difficulty !== 'All') filter.difficulty = difficulty;
      if (tag && tag !== 'All') filter.tags = { $in: [tag] };
      if (source && source !== 'All') filter.source = source;
      const problems = await Problem.find(filter, { solution: 0, solutions: 0 }).limit(100).lean();
      return res.json(problems.map(p => ({
        ...p,
        testCases: (p.testCases || []).filter(tc => !tc.isHidden),
      })));
    }

    const store = getFallbackStore();
    let result = store.problems || [];
    const lower = q.toLowerCase();
    if (q) result = result.filter(p => p.title.toLowerCase().includes(lower) || p.description?.toLowerCase().includes(lower));
    if (difficulty && difficulty !== 'All') result = result.filter(p => p.difficulty === difficulty);
    if (tag && tag !== 'All') result = result.filter(p => p.tags?.includes(tag));
    if (source && source !== 'All') result = result.filter(p => p.source === source);
    res.json(result.map(sanitizeProblem));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /problems/:id — single problem (public, solutions stripped) ─────────
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (isDBConnected() && mongoose.Types.ObjectId.isValid(id)) {
      // Explicitly exclude reference solutions from client response
      const problem = await Problem.findById(id, { solution: 0, solutions: 0 }).lean();
      if (problem) {
        return res.json({
          ...problem,
          testCases: (problem.testCases || []).filter(tc => !tc.isHidden),
        });
      }
    }
    const store = getFallbackStore();
    const problem = store.problems.find(
      p => p._id.toString() === id.toString() || p.title?.toLowerCase() === id.toLowerCase()
    );
    if (!problem) return res.status(404).json({ message: 'Problem not found' });
    res.json(sanitizeProblem(problem));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /problems — admin only create ────────────────────────────────────────
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    if (isDBConnected()) {
      const problem = new Problem(req.body);
      await problem.save();
      return res.status(201).json(sanitizeProblem(problem));
    }
    const store = getFallbackStore();
    const newProb = { ...req.body, _id: 'prob_' + (store.problems.length + 1), createdAt: new Date().toISOString() };
    store.problems.push(newProb);
    saveFallbackStore();
    res.status(201).json(sanitizeProblem(newProb));
  } catch (err) {
    res.status(500).json({ error: 'Error creating problem' });
  }
});

module.exports = router;
