'use strict';

const mongoose = require('mongoose');

const PLATFORM_ENUM = ['github', 'codeforces', 'leetcode', 'gfg', 'hackerrank', 'codechef'];

const codingStatsSnapshotSchema = new mongoose.Schema({
  userId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  platform:      { type: String, enum: PLATFORM_ENUM, required: true },
  snapshotDate:  { type: Date, default: Date.now, required: true },
  totalSolved:   { type: Number, default: 0 },
  easySolved:    { type: Number, default: 0 },
  mediumSolved:  { type: Number, default: 0 },
  hardSolved:    { type: Number, default: 0 },
  contestRating: { type: Number, default: null },
  contestRank:   { type: Number, default: null },
  globalRank:    { type: Number, default: null },
  contributions: { type: Number, default: null },
  publicRepos:   { type: Number, default: null },
  followers:     { type: Number, default: null },
  rawData:       { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

codingStatsSnapshotSchema.index({ userId: 1, platform: 1, snapshotDate: -1 });

module.exports = mongoose.model('CodingStatsSnapshot', codingStatsSnapshotSchema);
