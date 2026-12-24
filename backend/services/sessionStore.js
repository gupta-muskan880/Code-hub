/**
 * Refresh sessions: the single source of truth for who is still signed in.
 * MongoDB when connected, the dev-only JSON store otherwise. Nothing is cached
 * in process memory, so revocation applies at once and survives restarts.
 * Only SHA-256 hashes of refresh tokens are stored.
 */
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { RefreshSession } = require('../models/PlatformModels');
const { ensureArray, makeFallbackId } = require('../repositories/store');

const rows = () => ensureArray(getFallbackStore(), 'refreshSessions');
const isLive = (s) => !s.revokedAt && new Date(s.expiresAt).getTime() > Date.now();

async function create(doc) {
  if (isDBConnected()) {
    await RefreshSession.create(doc);
    return;
  }
  const store = getFallbackStore();
  // Keep revoked rows until expiry so replays are still recognised.
  store.refreshSessions = rows().filter((s) => new Date(s.expiresAt).getTime() > Date.now());
  store.refreshSessions.push({ _id: makeFallbackId('ses'), revokedAt: null, replacedByHash: null, ...doc });
  saveFallbackStore();
}

async function findByHash(tokenHash) {
  if (isDBConnected()) return RefreshSession.findOne({ tokenHash }).lean();
  return rows().find((s) => s.tokenHash === tokenHash) || null;
}

/** Atomically marks a live token as used. False means someone else got there first. */
async function claimForRotation(tokenHash, replacedByHash) {
  const change = { revokedAt: new Date(), replacedByHash, lastUsedAt: new Date() };
  if (isDBConnected()) {
    const claimed = await RefreshSession.findOneAndUpdate(
      { tokenHash, revokedAt: null, expiresAt: { $gt: new Date() } },
      { $set: change }
    );
    return Boolean(claimed);
  }
  const row = rows().find((s) => s.tokenHash === tokenHash);
  if (!row || !isLive(row)) return false;
  Object.assign(row, change);
  saveFallbackStore();
  return true;
}

async function revokeWhere(match) {
  if (isDBConnected()) {
    const result = await RefreshSession.updateMany(
      { ...match, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    return result.modifiedCount || 0;
  }
  let count = 0;
  for (const s of rows()) {
    if (!s.revokedAt && Object.entries(match).every(([k, v]) => s[k] === v)) {
      s.revokedAt = new Date().toISOString();
      count += 1;
    }
  }
  if (count) saveFallbackStore();
  return count;
}

const revokeFamily = (familyId) => (familyId ? revokeWhere({ familyId: String(familyId) }) : 0);
const revokeAllForUser = (userId) => revokeWhere({ userId: String(userId) });

async function isFamilyActive(familyId) {
  const id = String(familyId);
  if (isDBConnected()) {
    return Boolean(await RefreshSession.exists({ familyId: id, revokedAt: null, expiresAt: { $gt: new Date() } }));
  }
  return rows().some((s) => s.familyId === id && isLive(s));
}

async function listActive(userId) {
  const uid = String(userId);
  const found = isDBConnected()
    ? await RefreshSession.find({ userId: uid, revokedAt: null, expiresAt: { $gt: new Date() } })
      .sort({ lastUsedAt: -1 }).lean()
    : rows().filter((s) => s.userId === uid && isLive(s));
  return found.map((s) => ({
    sessionId: String(s._id),
    userAgent: s.userAgent || 'Unknown device',
    lastUsedAt: s.lastUsedAt,
    expiresAt: s.expiresAt,
  }));
}

/** Revokes the whole family behind a listed session id, only for its owner. */
async function revokeOwned(userId, sessionId) {
  const uid = String(userId);
  let row = null;
  if (isDBConnected()) {
    if (/^[a-f0-9]{24}$/i.test(sessionId)) {
      row = await RefreshSession.findOne({ _id: sessionId, userId: uid }).lean();
    }
  } else {
    row = rows().find((s) => String(s._id) === sessionId && s.userId === uid);
  }
  if (!row) return false;
  await revokeFamily(row.familyId);
  return true;
}

async function deleteAllForUser(userId) {
  const uid = String(userId);
  if (isDBConnected()) {
    await RefreshSession.deleteMany({ userId: uid });
    return;
  }
  getFallbackStore().refreshSessions = rows().filter((s) => s.userId !== uid);
  saveFallbackStore();
}

module.exports = {
  create,
  findByHash,
  claimForRotation,
  revokeFamily,
  revokeAllForUser,
  isFamilyActive,
  listActive,
  revokeOwned,
  deleteAllForUser,
};
