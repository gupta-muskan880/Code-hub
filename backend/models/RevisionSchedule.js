'use strict';

const mongoose = require('mongoose');

const revisionScheduleSchema = new mongoose.Schema(
  {
    userId:         { type: String,  required: true, index: true },
    problemId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    nextReviewDate: { type: Date,    required: true, default: Date.now },
    interval:       { type: Number,  default: 1 },
    easeFactor:     { type: Number,  default: 2.5 },
    repetitions:    { type: Number,  default: 0 },
    lastResult:     { type: String,  enum: ['again', 'hard', 'good', 'easy'], default: null },
  },
  { timestamps: true }
);

revisionScheduleSchema.index({ userId: 1, nextReviewDate: 1 });

module.exports = mongoose.model('RevisionSchedule', revisionScheduleSchema);
