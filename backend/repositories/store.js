/**
 * Shared dual-store persistence helper (Phase 3 & 22).
 * - Uses MongoDB Mongoose models whenever MongoDB is connected.
 * - Uses `local_db.json` fallback strictly in non-production dev/test mode.
 * - Never silently drops writes when MongoDB IS connected.
 */
const { isDBConnected, isProdFallbackBlocked, getFallbackStore, saveFallbackStore } = require('../db');

function makeFallbackId(prefix = 'rec') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function ensureArray(store, key) {
  if (!Array.isArray(store[key])) store[key] = [];
  return store[key];
}

function assertDbOrDevFallback(res) {
  if (isProdFallbackBlocked()) {
    res.status(503).json({ error: 'Database unavailable. Please try again later.' });
    return false;
  }
  return true;
}

async function listUserRecords({ Model, fallbackKey, userId, filter = {}, sort = { createdAt: -1 }, limit = 50 }) {
  if (isDBConnected()) {
    return Model.find({ userId: String(userId), ...filter }).sort(sort).limit(limit).lean();
  }
  const store = getFallbackStore();
  let items = ensureArray(store, fallbackKey).filter((item) => String(item.userId) === String(userId));
  for (const [k, v] of Object.entries(filter)) {
    if (v !== undefined) items = items.filter((item) => String(item[k]) === String(v));
  }
  const sortKey = Object.keys(sort)[0] || 'createdAt';
  const dir = sort[sortKey] === 1 ? 1 : -1;
  items = [...items].sort((a, b) => {
    const ta = new Date(a[sortKey] || 0).getTime();
    const tb = new Date(b[sortKey] || 0).getTime();
    return (ta - tb) * dir;
  });
  return items.slice(0, limit);
}

async function createUserRecord({ Model, fallbackKey, idPrefix = 'rec', doc }) {
  if (isDBConnected()) {
    const created = await Model.create(doc);
    return created.toObject ? created.toObject() : created;
  }
  const store = getFallbackStore();
  const list = ensureArray(store, fallbackKey);
  const now = new Date().toISOString();
  const item = {
    _id: makeFallbackId(idPrefix),
    ...doc,
    createdAt: doc.createdAt || now,
    updatedAt: doc.updatedAt || now,
  };
  list.unshift(item);
  saveFallbackStore();
  return item;
}

async function logLearningActivity(userId, activityType, { referenceId = '', topic = 'General', metadata = {} } = {}) {
  try {
    const { LearningActivity } = require('../models/PlatformModels');
    const doc = {
      userId: String(userId),
      activityType,
      referenceId: String(referenceId || ''),
      topic: String(topic || 'General').slice(0, 80),
      metadata,
      occurredAt: new Date().toISOString(),
    };
    if (isDBConnected()) {
      await LearningActivity.create({ ...doc, occurredAt: new Date() });
      return;
    }
    const store = getFallbackStore();
    const list = ensureArray(store, 'learningActivities');
    list.unshift({ _id: makeFallbackId('act'), ...doc });
    if (list.length > 5000) list.length = 5000;
    saveFallbackStore();
  } catch (err) {
    console.warn('LearningActivity log warning:', err.message);
  }
}

async function createNotification(userId, { type = 'system', title, message, link = '' }) {
  try {
    const { Notification } = require('../models/PlatformModels');
    const doc = {
      userId: String(userId),
      type,
      title: String(title || '').slice(0, 160),
      message: String(message || '').slice(0, 500),
      link: String(link || '').slice(0, 200),
      read: false,
    };
    if (isDBConnected()) {
      await Notification.create(doc);
      return;
    }
    const store = getFallbackStore();
    const list = ensureArray(store, 'notifications');
    list.unshift({ _id: makeFallbackId('ntf'), ...doc, createdAt: new Date().toISOString() });
    if (list.length > 2000) list.length = 2000;
    saveFallbackStore();
  } catch (err) {
    console.warn('Notification log warning:', err.message);
  }
}

module.exports = {
  makeFallbackId,
  ensureArray,
  assertDbOrDevFallback,
  listUserRecords,
  createUserRecord,
  logLearningActivity,
  createNotification,
};
