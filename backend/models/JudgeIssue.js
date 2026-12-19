const mongoose = require('mongoose');

/**
 * Records problems flagged during judging due to missing or invalid test cases
 * so administrators can review and remediate test configurations.
 */
const judgeIssueSchema = new mongoose.Schema(
  {
    problemId: { type: String, required: true, unique: true, index: true },
    problemTitle: { type: String, default: '' },
    reason: { type: String, default: 'no_valid_test_cases' },
    occurrences: { type: Number, default: 1 },
    resolved: { type: Boolean, default: false },
    lastReportedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('JudgeIssue', judgeIssueSchema);
