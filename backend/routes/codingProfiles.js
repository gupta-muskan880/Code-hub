const express = require('express');
const router = express.Router();

const ConnectedProfile = require('../models/ConnectedProfile');
const CodingStatsSnapshot = require('../models/CodingStatsSnapshot');
const UserData = require('../models/UserData');
const Submission = require('../models/Submission');
const User = require('../models/User');
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { protect } = require('./auth');
const { providerLimiter } = require('../middleware/rateLimiter');
const { getPlatform, listPlatforms } = require('../providers');
const { connectSchema, patchSchema, settingsSchema, firstIssue } = require('../validators/codingProfile');
const { buildDailyCounts } = require('../services/heatmap');

/* ── Storage guard ──────────────────────────────────────────────────────────
 * The fallback store is a development convenience only. In production we
 * must never silently persist profile data to local_db.json — writes fail
 * loudly with 503 instead.
 */
function storeMode(req, res) {
  if (isDBConnected()) return 'mongo';
  if (process.env.NODE_ENV === 'production') {
    res.status(503).json({ error: 'Profile service unavailable: database unreachable' });
    return null;
  }
  return 'fallback';
}

/* ── Fallback collections ────────────────────────────────────────────────── */
function fbProfiles() {
  const store = getFallbackStore();
  if (!Array.isArray(store.codingProfiles)) store.codingProfiles = [];
  return store.codingProfiles;
}
function fbSnapshots() {
  const store = getFallbackStore();
  if (!Array.isArray(store.codingSnapshots)) store.codingSnapshots = [];
  return store.codingSnapshots;
}
function fbUserData(userId) {
  const store = getFallbackStore();
  if (!store.userData) store.userData = {};
  if (!store.userData[userId]) {
    store.userData[userId] = { userId, bookmarks: [], notes: [], solvedProblems: [], badges: [], streak: 0 };
  }
  return store.userData[userId];
}
const newId = (prefix) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

/* ── Snapshot writer (dual-mode) ─────────────────────────────────────────── */
async function writeSnapshot(userId, platform, fields, source) {
  const payload = {
    userId,
    platform,
    source,
    solvedTotal: fields.solvedTotal ?? null,
    easy: fields.easy ?? null,
    medium: fields.medium ?? null,
    hard: fields.hard ?? null,
    rating: fields.rating ?? null,
    rank: fields.rank ?? null,
    contestsCount: fields.contestsCount ?? null,
    repos: fields.repos ?? null,
    contributionsLastYear: fields.contributionsLastYear ?? null,
    capturedAt: new Date(),
  };
  if (isDBConnected()) {
    return CodingStatsSnapshot.create(payload);
  }
  const doc = { _id: newId('snap'), ...payload, createdAt: payload.capturedAt.toISOString() };
  fbSnapshots().unshift(doc);
  saveFallbackStore();
  return doc;
}

async function latestSnapshots(userId) {
  if (isDBConnected()) {
    const all = await CodingStatsSnapshot.find({ userId }).sort({ capturedAt: -1 }).lean();
    const latest = new Map();
    for (const s of all) {
      if (!latest.has(s.platform)) latest.set(s.platform, s);
    }
    return { latest, all };
  }
  const store = getFallbackStore();
  const all = [...(store.codingSnapshots || [])].filter(s => s.userId === userId);
  const latest = new Map();
  for (const s of all) latest.set(s.platform, s);
  return { latest, all };
}

/* ── Connection helpers ──────────────────────────────────────────────────── */
async function findConnection(userId, idOrPlatform) {
  if (isDBConnected()) {
    const byId = /^[a-f0-9]{24}$/i.test(idOrPlatform)
      ? await ConnectedProfile.findOne({ _id: idOrPlatform, userId })
      : null;
    return byId || await ConnectedProfile.findOne({ userId, platform: idOrPlatform });
  }
  return fbProfiles().find(p => p.userId === userId && (p._id === idOrPlatform || p.platform === idOrPlatform)) || null;
}

async function listConnections(userId) {
  if (isDBConnected()) {
    return ConnectedProfile.find({ userId }).sort({ createdAt: 1 }).lean();
  }
  return fbProfiles().filter(p => p.userId === userId);
}

function publicConnection(p) {
  return {
    _id: p._id,
    platform: p.platform,
    handle: p.handle,
    profileUrl: p.profileUrl,
    mode: p.mode,
    manualStats: p.manualStats || {},
    lastSyncAt: p.lastSyncAt || null,
    lastSyncStatus: p.lastSyncStatus || null,
    lastSyncError: p.lastSyncError || '',
    createdAt: p.createdAt,
  };
}

/* ── GET / — platform catalog + own connections ──────────────────────────── */
router.get('/', protect, async (req, res) => {
  try {
    const connections = await listConnections(req.user.id);
    res.json({
      platforms: listPlatforms(),
      connections: connections.map(publicConnection),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load coding profiles' });
  }
});

/* ── POST / — connect a platform ────────────────────────────────────────── */
router.post('/', protect, async (req, res) => {
  const mode = storeMode(req, res);
  if (!mode) return;

  const parsed = connectSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: firstIssue(parsed.error.issues[0]) });
  }
  const { platform, handle, profileUrl } = parsed.data;
  const cfg = getPlatform(platform);
  if (!cfg) return res.status(400).json({ error: 'Unknown platform' });

  const userId = req.user.id;

  // Duplicate prevention (single connection per platform per user)
  const existing = await findConnection(userId, platform);
  if (existing) {
    return res.status(409).json({ error: `${cfg.label} profile already connected` });
  }

  const finalUrl = profileUrl || cfg.profileUrlTemplate(handle);
  const doc = {
    userId,
    platform,
    handle,
    profileUrl: finalUrl,
    mode: cfg.apiEnabled ? 'linked' : 'manual',
    manualStats: {},
    lastSyncAt: null,
    lastSyncStatus: null,
    lastSyncError: '',
  };

  try {
    if (mode === 'mongo') {
      const created = await ConnectedProfile.create(doc);
      return res.status(201).json(publicConnection(created));
    }
    const record = { _id: newId('cp'), ...doc, createdAt: new Date().toISOString() };
    fbProfiles().push(record);
    saveFallbackStore();
    return res.status(201).json(publicConnection(record));
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: `${cfg.label} profile already connected` });
    }
    return res.status(500).json({ error: 'Failed to connect profile' });
  }
});

/* ── PATCH /settings — public sharing consent ───────────────────────────── */
router.patch('/settings', protect, async (req, res) => {
  const mode = storeMode(req, res);
  if (!mode) return;

  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: firstIssue(parsed.error.issues[0]) });
  }
  const userId = req.user.id;

  try {
    if (mode === 'mongo') {
      let userData = await UserData.findOne({ userId });
      if (!userData) userData = new UserData({ userId });
      if (parsed.data.publicProfileEnabled !== undefined) {
        userData.publicProfileEnabled = parsed.data.publicProfileEnabled;
      }
      if (parsed.data.publicHandle !== undefined) {
        userData.publicHandle = parsed.data.publicHandle;
      }
      await userData.save();
    } else {
      const uData = fbUserData(userId);
      if (parsed.data.publicProfileEnabled !== undefined) uData.publicProfileEnabled = parsed.data.publicProfileEnabled;
      if (parsed.data.publicHandle !== undefined) uData.publicHandle = parsed.data.publicHandle;
      saveFallbackStore();
    }
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to save sharing settings' });
  }
});

/* ── GET /analytics — cross-platform dashboard payload ──────────────────── */
router.get('/analytics', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const connections = await listConnections(userId);
    const { latest } = await latestSnapshots(userId);

    const platformBreakdown = connections.map((c) => {
      const cfg = getPlatform(c.platform);
      const snap = latest.get(c.platform) || null;
      const manual = c.mode === 'manual';
      const stats = manual
        ? (c.manualStats || {})
        : (snap ? {
            solvedTotal: snap.solvedTotal,
            easy: snap.easy, medium: snap.medium, hard: snap.hard,
            rating: snap.rating, rank: snap.rank,
            contestsCount: snap.contestsCount,
            repos: snap.repos, contributionsLastYear: snap.contributionsLastYear,
          } : {});
      return {
        platform: c.platform,
        label: cfg?.label || c.platform,
        handle: c.handle,
        profileUrl: c.profileUrl,
        apiEnabled: Boolean(cfg?.apiEnabled),
        mode: c.mode,
        lastSyncAt: c.lastSyncAt || null,
        lastSyncStatus: c.lastSyncStatus || null,
        lastSyncError: c.lastSyncError || '',
        // provenance: manual connection -> user-entered; linked -> last snapshot's source
        source: manual ? 'manual' : (snap?.source || null),
        stats,
      };
    });

    // Aggregates — never a blended "universal rating" (ratings are not comparable).
    let solvedSum = 0;
    let solvedReported = 0;
    for (const p of platformBreakdown) {
      const v = p.stats?.solvedTotal;
      if (typeof v === 'number') { solvedSum += v; solvedReported++; }
    }

    // Heatmap from the user's NexQode submission history (real activity only).
    let submissionDates = [];
    if (isDBConnected()) {
      const subs = await Submission.find({ userId }).select('createdAt').lean();
      submissionDates = subs.map(s => s.createdAt);
    } else {
      const store = getFallbackStore();
      submissionDates = (store.submissions || []).filter(s => s.userId === userId).map(s => s.createdAt);
    }
    const heatmap = buildDailyCounts(submissionDates, 365);

    // Consent state
    let consent = { publicProfileEnabled: false, publicHandle: null };
    if (isDBConnected()) {
      const ud = await UserData.findOne({ userId }).select('publicProfileEnabled publicHandle');
      if (ud) consent = { publicProfileEnabled: Boolean(ud.publicProfileEnabled), publicHandle: ud.publicHandle || null };
    } else {
      const uData = getFallbackStore().userData?.[userId];
      if (uData) consent = { publicProfileEnabled: Boolean(uData.publicProfileEnabled), publicHandle: uData.publicHandle || null };
    }

    res.json({
      platforms: listPlatforms(),
      connections: platformBreakdown,
      aggregates: {
        solvedSum,
        solvedReported,
        // Cross-platform problem identity cannot be deduplicated reliably —
        // the sum is explicitly labeled as non-unique.
        solvedSumIsUniqueTotal: false,
        connectedCount: connections.length,
      },
      heatmap,
      consent,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to build profile analytics' });
  }
});

/* ── GET /public/:handle — consent-gated shared profile ─────────────────── */
router.get('/public/:handle', async (req, res) => {
  try {
    const handle = String(req.params.handle || '').toLowerCase();
    if (!handle) return res.status(404).json({ error: 'Profile not found' });

    let ownerUserId = null;
    let ownerUsername = null;
    if (isDBConnected()) {
      const ud = await UserData.findOne({ publicProfileEnabled: true, publicHandle: handle }).lean();
      if (!ud) return res.status(404).json({ error: 'Profile not found or not shared' });
      ownerUserId = ud.userId;
      const u = await User.findById(ownerUserId).select('username');
      ownerUsername = u?.username || 'Developer';
    } else {
      const store = getFallbackStore();
      const entry = Object.values(store.userData || {}).find(
        (ud) => ud.publicProfileEnabled === true && String(ud.publicHandle || '').toLowerCase() === handle
      );
      if (!entry) return res.status(404).json({ error: 'Profile not found or not shared' });
      ownerUserId = entry.userId;
      const u = (store.users || []).find(usr => usr._id === ownerUserId);
      ownerUsername = u?.username || 'Developer';
    }

    const connections = await listConnections(ownerUserId);
    const { latest } = await latestSnapshots(ownerUserId);

    const shared = connections.map((c) => {
      const cfg = getPlatform(c.platform);
      const snap = latest.get(c.platform) || null;
      const manual = c.mode === 'manual';
      return {
        platform: c.platform,
        label: cfg?.label || c.platform,
        handle: c.handle,
        profileUrl: c.profileUrl,
        source: manual ? 'manual' : (snap?.source || null),
        stats: manual
          ? (c.manualStats || {})
          : (snap ? {
              solvedTotal: snap.solvedTotal, easy: snap.easy, medium: snap.medium, hard: snap.hard,
              rating: snap.rating, rank: snap.rank, contestsCount: snap.contestsCount,
              repos: snap.repos, contributionsLastYear: snap.contributionsLastYear,
            } : {}),
      };
    });

    // Public payload contains no email, no ids, no sync diagnostics.
    res.json({ username: ownerUsername, platforms: shared });
  } catch {
    res.status(500).json({ error: 'Failed to load public profile' });
  }
});

/* ── PATCH /:id — update handle / URL / manual statistics ──────────────── */
router.patch('/:id', protect, async (req, res) => {
  const mode = storeMode(req, res);
  if (!mode) return;

  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: firstIssue(parsed.error.issues[0]) });
  }
  const userId = req.user.id;
  const conn = await findConnection(userId, req.params.id);
  if (!conn) return res.status(404).json({ error: 'Connection not found' });
  const cfg = getPlatform(conn.platform);

  try {
    const updates = parsed.data;

    if (mode === 'mongo') {
      if (updates.handle) {
        conn.handle = updates.handle;
        conn.profileUrl = cfg.profileUrlTemplate(updates.handle);
      }
      if (updates.profileUrl) conn.profileUrl = updates.profileUrl;
      if (updates.manualStats) {
        conn.manualStats = { ...(conn.manualStats?.toObject?.() || conn.manualStats || {}), ...updates.manualStats };
        if (conn.mode === 'manual') {
          await writeSnapshot(userId, conn.platform, updates.manualStats, 'manual');
          conn.lastSyncAt = new Date();
          conn.lastSyncStatus = 'ok';
          conn.lastSyncError = '';
        }
      }
      await conn.save();
      return res.json(publicConnection(conn));
    }

    // Fallback store
    if (updates.handle) {
      conn.handle = updates.handle;
      conn.profileUrl = cfg.profileUrlTemplate(updates.handle);
    }
    if (updates.profileUrl) conn.profileUrl = updates.profileUrl;
    if (updates.manualStats) {
      conn.manualStats = { ...(conn.manualStats || {}), ...updates.manualStats };
      if (conn.mode === 'manual') {
        await writeSnapshot(userId, conn.platform, updates.manualStats, 'manual');
        conn.lastSyncAt = new Date().toISOString();
        conn.lastSyncStatus = 'ok';
        conn.lastSyncError = '';
      }
    }
    saveFallbackStore();
    return res.json(publicConnection(conn));
  } catch {
    res.status(500).json({ error: 'Failed to update connection' });
  }
});

/* ── POST /:id/sync — live provider synchronization ────────────────────── */
router.post('/:id/sync', protect, providerLimiter, async (req, res) => {
  const mode = storeMode(req, res);
  if (!mode) return;

  const userId = req.user.id;
  const conn = await findConnection(userId, req.params.id);
  if (!conn) return res.status(404).json({ error: 'Connection not found' });

  const cfg = getPlatform(conn.platform);
  if (!cfg?.apiEnabled || !cfg.provider) {
    // Manual platform: statistics are user-entered, never fetched or invented.
    if (mode === 'mongo') {
      conn.lastSyncStatus = 'unsupported';
      conn.lastSyncError = 'Platform has no authorized API — statistics are user-entered';
      await conn.save();
    } else {
      conn.lastSyncStatus = 'unsupported';
      conn.lastSyncError = 'Platform has no authorized API — statistics are user-entered';
      saveFallbackStore();
    }
    return res.status(400).json({
      status: 'unsupported',
      error: `${cfg?.label || 'This platform'} does not expose an authorized API. Update statistics manually.`,
    });
  }

  try {
    const result = await cfg.provider.fetchProfile(conn.handle);
    const stats = result.stats || {};

    const snap = await writeSnapshot(userId, conn.platform, {
      solvedTotal: stats.solvedTotal ?? null,
      easy: stats.easy ?? null,
      medium: stats.medium ?? null,
      hard: stats.hard ?? null,
      rating: stats.rating ?? null,
      rank: stats.rank ?? null,
      contestsCount: stats.contestsCount ?? null,
      repos: stats.repos ?? null,
      contributionsLastYear: stats.contributionsLastYear ?? null,
    }, 'api');

    if (mode === 'mongo') {
      conn.profileUrl = result.profileUrl || conn.profileUrl;
      conn.lastSyncAt = new Date();
      conn.lastSyncStatus = 'ok';
      conn.lastSyncError = '';
      await conn.save();
      return res.json({ status: 'ok', profile: publicConnection(conn), snapshot: snap, stats });
    }
    conn.profileUrl = result.profileUrl || conn.profileUrl;
    conn.lastSyncAt = new Date().toISOString();
    conn.lastSyncStatus = 'ok';
    conn.lastSyncError = '';
    saveFallbackStore();
    return res.json({ status: 'ok', profile: publicConnection(conn), snapshot: snap, stats });
  } catch (err) {
    // Partial-failure contract: HTTP 200 with explicit failure payload so one
    // failing platform never blocks the dashboard or other platforms.
    const message = err?.status === 404
      ? 'Profile not found on the platform — check your handle'
      : 'Provider request failed — try refreshing again shortly';
    if (mode === 'mongo') {
      conn.lastSyncAt = new Date();
      conn.lastSyncStatus = 'failed';
      conn.lastSyncError = message;
      await conn.save();
    } else {
      conn.lastSyncAt = new Date().toISOString();
      conn.lastSyncStatus = 'failed';
      conn.lastSyncError = message;
      saveFallbackStore();
    }
    return res.json({ status: 'failed', error: message });
  }
});

/* ── GET /:id/history — snapshot history (own only) ─────────────────────── */
router.get('/:id/history', protect, async (req, res) => {
  const mode = storeMode(req, res);
  if (!mode) return;

  const userId = req.user.id;
  const conn = await findConnection(userId, req.params.id);
  if (!conn) return res.status(404).json({ error: 'Connection not found' });

  const { all } = await latestSnapshots(userId);
  const platformSnaps = all
    .filter(s => s.platform === conn.platform)
    .sort((a, b) => new Date(b.capturedAt) - new Date(a.capturedAt))
    .slice(0, 90);

  res.json({
    platform: conn.platform,
    snapshots: platformSnaps.map(s => ({
      capturedAt: s.capturedAt,
      source: s.source,
      solvedTotal: s.solvedTotal ?? null,
      easy: s.easy ?? null, medium: s.medium ?? null, hard: s.hard ?? null,
      rating: s.rating ?? null, rank: s.rank ?? null,
      contestsCount: s.contestsCount ?? null,
      repos: s.repos ?? null,
      contributionsLastYear: s.contributionsLastYear ?? null,
    })),
  });
});

/* ── DELETE /:id — disconnect (own only) ────────────────────────────────── */
router.delete('/:id', protect, async (req, res) => {
  const mode = storeMode(req, res);
  if (!mode) return;

  const userId = req.user.id;
  const conn = await findConnection(userId, req.params.id);
  if (!conn) return res.status(404).json({ error: 'Connection not found' });

  try {
    if (mode === 'mongo') {
      await CodingStatsSnapshot.deleteMany({ userId, platform: conn.platform });
      await ConnectedProfile.deleteOne({ _id: conn._id, userId });
    } else {
      const store = getFallbackStore();
      store.codingSnapshots = (store.codingSnapshots || []).filter(s => !(s.userId === userId && s.platform === conn.platform));
      store.codingProfiles = fbProfiles().filter(p => p._id !== conn._id);
      saveFallbackStore();
    }
    res.json({ success: true, disconnected: conn.platform });
  } catch {
    res.status(500).json({ error: 'Failed to disconnect profile' });
  }
});

module.exports = router;
