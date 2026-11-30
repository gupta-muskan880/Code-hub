const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', index: true },
  problemTitle: { type: String, default: '' },
  code: { type: String, required: true },
  language: { type: String, required: true },
  status: {
    type: String,
    enum: [
      'Accepted',
      'Wrong Answer',
      'Time Limit Exceeded',
      'Memory Limit Exceeded',
      'Runtime Error',
      'Compilation Error',
      'Submission Error',
    ],
    default: 'Accepted',
  },
  runtime: { type: String, default: '' },
  memory: { type: String, default: '' },
  testsPassed: { type: Number, default: 0 },
  totalTests: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Submission', submissionSchema);
