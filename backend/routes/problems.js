const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const Problem = require('../models/Problem');
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { protect, adminOnly } = require('./auth');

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

      const [problems, total] = await Promise.all([
        Problem.find(filter).sort({ createdAt: 1 }).skip(skip).limit(limitNum),
        Problem.countDocuments(filter),
      ]);
      return res.json({ problems, total, page: pageNum, pages: Math.ceil(total / limitNum) });
    }

    // Fallback: in-memory filter + slice
    const store = getFallbackStore();
    let result = store.problems || [];
    if (search)     result = result.filter(p => p.title?.toLowerCase().includes(search.toLowerCase()));
    if (difficulty && difficulty !== 'All') result = result.filter(p => p.difficulty === difficulty);
    if (tag        && tag        !== 'All') result = result.filter(p => p.tags?.includes(tag));
    if (source     && source     !== 'All') result = result.filter(p => p.source?.toLowerCase() === source.toLowerCase());
    const total = result.length;
    const paged = result.slice(skip, skip + limitNum);
    res.json({ problems: paged, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (err) {
    res.status(500).json({ error: 'Error fetching problems', details: err.message });
  }
});

router.get('/summary', async (req, res) => {
  try {
    let list = [];
    if (isDBConnected()) {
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

    // Select a curated representative sample across difficulties & sources without descriptions
    const preferredTitles = [
      'Two Sum',
      'Valid Anagram',
      'Maximum Subarray',
      'Group Anagrams',
      'Binary Search',
      'Merge Intervals',
      'Course Schedule',
      'Coin Change',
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

    res.json({
      total: list.length,
      difficultyCounts,
      tagCounts,
      sourceCounts,
      popularProblems: picked,
    });
  } catch (err) {
    res.status(500).json({ error: 'Error building problem summary', details: err.message });
  }
});

router.get('/search', async (req, res) => {
  try {
    const { q = '', difficulty, tag, source } = req.query;
    if (isDBConnected()) {
      const filter = {};
      if (q) filter.title = { $regex: q, $options: 'i' };
      if (difficulty && difficulty !== 'All') filter.difficulty = difficulty;
      if (tag && tag !== 'All') filter.tags = { $in: [tag] };
      if (source && source !== 'All') filter.source = source;
      const problems = await Problem.find(filter).limit(100);
      return res.json(problems);
    }

    const store = getFallbackStore();
    let result = store.problems || [];
    if (q) {
      const lower = q.toLowerCase();
      result = result.filter(p => p.title.toLowerCase().includes(lower) || p.description.toLowerCase().includes(lower));
    }
    if (difficulty && difficulty !== 'All') {
      result = result.filter(p => p.difficulty === difficulty);
    }
    if (tag && tag !== 'All') {
      result = result.filter(p => p.tags && p.tags.includes(tag));
    }
    if (source && source !== 'All') {
      result = result.filter(p => p.source === source);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (isDBConnected() && mongoose.Types.ObjectId.isValid(id)) {
      const problem = await Problem.findById(id);
      if (problem) return res.json(problem);
    }
    const store = getFallbackStore();
    const problem = store.problems.find(p => p._id.toString() === id.toString() || p.title.toLowerCase() === id.toLowerCase());
    if (!problem) return res.status(404).json({ message: 'Problem not found' });
    res.json(problem);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', protect, adminOnly, async (req, res) => {
  try {
    if (isDBConnected()) {
      const problem = new Problem(req.body);
      await problem.save();
      return res.status(201).json(problem);
    }
    const store = getFallbackStore();
    const newProb = { ...req.body, _id: 'prob_' + (store.problems.length + 1), createdAt: new Date().toISOString() };
    store.problems.push(newProb);
    saveFallbackStore();
    res.status(201).json(newProb);
  } catch (err) {
    res.status(500).json({ error: 'Error creating problem' });
  }
});

module.exports = router;
