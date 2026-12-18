const mongoose = require('mongoose');

const PLATFORMS = ['leetcode', 'gfg', 'hackerrank', 'codechef', 'codeforces', 'github'];

const manualStatsSchema = new mongoose.Schema({
  solvedTotal: { type: Number, min: 0, default: null },
  easy:        { type: Number, min: 0, default: null },
  medium:      { type: Number, min: 0, default: null },
  hard:        { type: Number, min: 0, default: null },
  rating:      { type: Number, default: null },
  rank:        { type: String, default: null },
}, { _id: false });

const connectedProfileSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  platform: { type: String, enum: PLATFORMS, required: true },
  handle: { type: String, required: true, trim: true },
  profileUrl: { type: String, required: true, trim: true },
  // linked = live-syncable provider; manual = user-maintained statistics
  mode: { type: String, enum: ['linked', 'manual'], default: 'linked' },
  manualStats: { type: manualStatsSchema, default: () => ({}) },
  lastSyncAt: { type: Date, default: null },
  lastSyncStatus: { type: String, enum: ['ok', 'failed', 'unsupported'], default: null },
  lastSyncError: { type: String, default: '' },
}, { timestamps: true });

// One connection per platform per user — enforced at schema and route level.
connectedProfileSchema.index({ userId: 1, platform: 1 }, { unique: true });

module.exports = mongoose.model('ConnectedProfile', connectedProfileSchema);
module.exports.PLATFORMS = PLATFORMS;
