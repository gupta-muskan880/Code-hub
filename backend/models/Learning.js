const mongoose = require('mongoose');

const mistakeRecordSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  submissionId: { type: String, default: '' },
  problemId: { type: String, default: '' },
  problemTitle: { type: String, default: '' },
  category: { type: String, required: true },
  language: { type: String, default: 'JavaScript' },
  evidence: { type: String, default: '' },
  confidence: { type: String, enum: ['confirmed', 'high', 'medium', 'low'], default: 'medium' },
  explanation: { type: String, default: '' },
  suggestedCorrection: { type: String, default: '' },
  reviewStatus: { type: String, enum: ['open', 'reviewed', 'disputed'], default: 'open' },
}, { timestamps: true });

mistakeRecordSchema.index({ userId: 1, createdAt: -1 });
mistakeRecordSchema.index({ userId: 1, submissionId: 1 });

const revisionItemSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  sourceType: { type: String, enum: ['dsa', 'sql', 'cs', 'aptitude', 'mistake'], default: 'dsa' },
  referenceId: { type: String, required: true },
  title: { type: String, required: true },
  topic: { type: String, default: 'General' },
  intervalIndex: { type: Number, default: 0 },
  intervalDays: { type: Number, default: 1 },
  dueAt: { type: Date, required: true, index: true },
  lastReviewedAt: { type: Date, default: null },
  lastRating: { type: String, enum: ['again', 'hard', 'good', 'easy', ''], default: '' },
  reviewCount: { type: Number, default: 0 },
  mastery: { type: Number, default: 0, min: 0, max: 100 },
}, { timestamps: true });

revisionItemSchema.index({ userId: 1, sourceType: 1, referenceId: 1 }, { unique: true });

const studyPlanSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, index: true },
  targetRole: { type: String, default: 'Software Engineer' },
  skillLevel: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'intermediate' },
  deadline: { type: String, default: '' },
  dailyMinutes: { type: Number, default: 90, min: 15, max: 480 },
  preferredLanguage: { type: String, default: 'javascript' },
  weakTopics: [{ type: String }],
  tasks: [{
    id: String,
    title: String,
    topic: String,
    category: String,
    estimatedMinutes: Number,
    dayOffset: Number,
    completed: { type: Boolean, default: false },
    locked: { type: Boolean, default: false },
  }],
  generatedBy: { type: String, enum: ['deterministic', 'ai_assisted'], default: 'deterministic' },
}, { timestamps: true });

const MistakeRecord = mongoose.models.MistakeRecord || mongoose.model('MistakeRecord', mistakeRecordSchema);
const RevisionItem = mongoose.models.RevisionItem || mongoose.model('RevisionItem', revisionItemSchema);
const StudyPlan = mongoose.models.StudyPlan || mongoose.model('StudyPlan', studyPlanSchema);

module.exports = { MistakeRecord, RevisionItem, StudyPlan };
