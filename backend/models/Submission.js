const mongoose = require('mongoose');
const { ALL_SUBMISSION_STATUSES, UNAVAILABLE_METRIC, VERDICTS } = require('../utils/judging');

const submissionSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', index: true },
  problemTitle: { type: String, default: '' },
  code: { type: String, required: true },
  language: { type: String, required: true },
  status: {
    type: String,
    enum: ALL_SUBMISSION_STATUSES,
    default: VERDICTS.PENDING,
  },
  runtime: { type: String, default: UNAVAILABLE_METRIC },
  memory: { type: String, default: UNAVAILABLE_METRIC },
  testsPassed: { type: Number, default: 0 },
  totalTests: { type: Number, default: 0 },
  publicTestsPassed: { type: Number, default: 0 },
  publicTestsTotal: { type: Number, default: 0 },
  hiddenTestsPassed: { type: Number, default: 0 },
  hiddenTestsTotal: { type: Number, default: 0 },
  executedAt: { type: Date, default: null },
}, { timestamps: true });

module.exports = mongoose.model('Submission', submissionSchema);
