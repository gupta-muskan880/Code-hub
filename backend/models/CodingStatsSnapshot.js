const mongoose = require('mongoose');

/**
 * CodingStatsSnapshot — immutable point-in-time statistics per platform.
 * Every numeric field carries provenance via `source` ('api' | 'manual').
 * Unavailable metrics stay null — never fabricated.
 */
const codingStatsSnapshotSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  platform: { type: String, required: true },
  capturedAt: { type: Date, default: Date.now, index: true },
  solvedTotal: { type: Number, min: 0, default: null },
  easy:   { type: Number, min: 0, default: null },
  medium: { type: Number, min: 0, default: null },
  hard:   { type: Number, min: 0, default: null },
  rating: { type: Number, default: null },
  rank:   { type: String, default: null },
  contestsCount: { type: Number, min: 0, default: null },
  repos:  { type: Number, min: 0, default: null },
  contributionsLastYear: { type: Number, min: 0, default: null },
  // provenance: 'api' for live provider sync, 'manual' for user-entered values
  source: { type: String, enum: ['api', 'manual'], required: true },
}, { timestamps: true });

codingStatsSnapshotSchema.index({ userId: 1, platform: 1, capturedAt: -1 });

module.exports = mongoose.model('CodingStatsSnapshot', codingStatsSnapshotSchema);
