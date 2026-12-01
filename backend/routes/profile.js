'use strict';

const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const { protect } = require('../middleware/auth');
const ConnectedProfile = require('../models/ConnectedProfile');
const CodingStatsSnapshot = require('../models/CodingStatsSnapshot');
const { syncPlatform } = require('../services/platformSync');

const PLATFORM_ENUM = ['github', 'codeforces', 'leetcode', 'gfg', 'hackerrank', 'codechef'];

const USERNAME_REGEX = /^[a-zA-Z0-9_.-]+$/;

const syncLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  message: { error: 'Too many sync requests' },
});

const readLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  message: { error: 'Too many requests' },
});

const connectBodySchema = z.object({
  platform: z.enum(PLATFORM_ENUM),
  username: z.string().min(1).max(100).regex(USERNAME_REGEX, 'Invalid username format'),
});

// ── GET /api/profile/platforms ──
router.get('/platforms', readLimiter, protect, async (req, res) => {
  try {
    const profiles = await ConnectedProfile.find({ userId: req.user.id });
    res.json(profiles);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch platforms' });
  }
});

// ── POST /api/profile/connect ──
router.post('/connect', readLimiter, protect, async (req, res) => {
  const parsed = connectBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.issues });
  }
  const { platform, username } = parsed.data;
  try {
    const profile = await ConnectedProfile.findOneAndUpdate(
      { userId: req.user.id, platform },
      { userId: req.user.id, platform, username },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: 'Failed to connect platform' });
  }
});

// ── DELETE /api/profile/disconnect/:platform ──
router.delete('/disconnect/:platform', readLimiter, protect, async (req, res) => {
  const { platform } = req.params;
  if (!PLATFORM_ENUM.includes(platform)) {
    return res.status(400).json({ error: 'Invalid platform' });
  }
  try {
    await ConnectedProfile.deleteOne({ userId: req.user.id, platform });
    res.json({ disconnected: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to disconnect platform' });
  }
});

// ── POST /api/profile/sync/:platform ──
router.post('/sync/:platform', syncLimiter, protect, async (req, res) => {
  const { platform } = req.params;
  if (!PLATFORM_ENUM.includes(platform)) {
    return res.status(400).json({ error: 'Invalid platform' });
  }
  try {
    const cp = await ConnectedProfile.findOne({ userId: req.user.id, platform });
    if (!cp) return res.status(404).json({ error: 'Platform not connected' });

    const result = await syncPlatform(req.user.id, platform, cp.username);

    if (!result.error && !result.manual) {
      cp.lastSyncedAt = new Date();
      await cp.save();
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Sync failed' });
  }
});

// ── GET /api/profile/stats ──
router.get('/stats', readLimiter, protect, async (req, res) => {
  try {
    const stats = await CodingStatsSnapshot.aggregate([
      { $match: { userId: req.user.id } },
      { $sort: { snapshotDate: -1 } },
      { $group: { _id: '$platform', latest: { $first: '$$ROOT' } } },
      { $replaceRoot: { newRoot: '$latest' } },
    ]);
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// ── GET /api/profile/public/:userId ──
router.get('/public/:userId', readLimiter, async (req, res) => {
  try {
    const profiles = await ConnectedProfile.find({ userId: req.params.userId, isPublic: true });
    if (profiles.length === 0) {
      return res.status(404).json({ error: 'Profile not found or set to private' });
    }
    const platforms = profiles.map(p => p.platform);
    const snapshots = await CodingStatsSnapshot.aggregate([
      { $match: { userId: req.params.userId, platform: { $in: platforms } } },
      { $sort: { snapshotDate: -1 } },
      { $group: { _id: '$platform', latest: { $first: '$$ROOT' } } },
      { $replaceRoot: { newRoot: '$latest' } },
    ]);
    res.json({ profiles, snapshots });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch public profile' });
  }
});

// ── GET /api/profile/github/repos ──
router.get('/github/repos', readLimiter, protect, async (req, res) => {
  try {
    const cp = await ConnectedProfile.findOne({ userId: req.user.id, platform: 'github' });
    if (!cp) return res.status(404).json({ error: 'GitHub not connected' });

    const username = cp.username;
    if (!USERNAME_REGEX.test(username)) {
      return res.status(400).json({ error: 'Stored username is invalid' });
    }

    const headers = {
      'User-Agent': 'NexQode-App',
      'Accept': 'application/vnd.github.v3+json',
    };
    if (process.env.GITHUB_TOKEN) {
      headers['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let reposRes;
    try {
      reposRes = await fetch(
        `https://api.github.com/users/${username}/repos?per_page=100&sort=updated`,
        { headers, signal: controller.signal }
      );
    } finally {
      clearTimeout(timer);
    }

    if (!reposRes.ok) {
      return res.status(502).json({ error: `GitHub API error: ${reposRes.status}` });
    }

    const repos = await reposRes.json();
    res.json(repos);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch GitHub repos' });
  }
});

module.exports = router;
