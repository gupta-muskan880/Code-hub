const mongoose = require('mongoose');

/**
 * MistakePattern — stores AI-identified recurring error patterns
 * per user. Populated by POST /ai/mistakes and read by GET /user/mistakes.
 */
const mistakePatternSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true,
  },
  // Short label: e.g. "Off-by-one in loop bounds"
  pattern: {
    type: String,
    required: true,
    trim: true,
  },
  // How many times this pattern was observed
  count: {
    type: Number,
    default: 1,
    min: 1,
  },
  // Problems where this pattern was observed
  problems: [{
    problemId: { type: String },      // may be ObjectId string or fallback string
    title:     { type: String, default: '' },
    status:    { type: String, default: 'Wrong Answer' },
  }],
  lastSeen: {
    type: Date,
    default: Date.now,
  },
  // AI-generated explanation of the pattern and how to fix it
  aiInsight: {
    type: String,
    default: '',
  },
}, { timestamps: true });

// Compound index for fast per-user lookup
mistakePatternSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('MistakePattern', mistakePatternSchema);
