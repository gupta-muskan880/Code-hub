const mongoose = require('mongoose');

// ── 1. SQLSubmission ──────────────────────────────────────────────────────────
const sqlSubmissionSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  problemId: { type: String, required: true, index: true },
  problemTitle: { type: String, default: '' },
  query: { type: String, default: '', maxlength: 5000 },
  status: {
    type: String,
    enum: ['Accepted', 'Wrong Answer', 'Runtime Error', 'Time Limit Exceeded', 'Internal Judge Error'],
    required: true,
  },
  passed: { type: Number, default: 0, min: 0 },
  total: { type: Number, default: 0, min: 0 },
  executionMs: { type: Number, default: null },
}, { timestamps: true });
sqlSubmissionSchema.index({ userId: 1, createdAt: -1 });
sqlSubmissionSchema.index({ userId: 1, problemId: 1 });

// ── 2. QuizAttempt (CS Fundamentals & Aptitude) ───────────────────────────────
const quizAttemptSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  lab: { type: String, enum: ['cs', 'aptitude'], required: true, index: true },
  moduleOrTopic: { type: String, default: 'mixed' },
  timed: { type: Boolean, default: false },
  durationSeconds: { type: Number, default: null },
  score: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 },
  percentage: { type: Number, default: 0, min: 0, max: 100 },
  answers: [{
    questionId: String,
    topic: String,
    picked: Number,
    correctIndex: Number,
    isCorrect: Boolean,
  }],
}, { timestamps: true });
quizAttemptSchema.index({ userId: 1, lab: 1, createdAt: -1 });

// ── 3. Internship (Curated Official Listings) ─────────────────────────────────
const internshipSchema = new mongoose.Schema({
  company: { type: String, required: true, trim: true, maxlength: 120 },
  role: { type: String, required: true, trim: true, maxlength: 120 },
  location: { type: String, default: '', maxlength: 120 },
  eligibility: { type: String, default: '', maxlength: 200 },
  stipend: { type: String, default: 'Not specified', maxlength: 80 },
  duration: { type: String, default: '', maxlength: 80 },
  deadline: { type: String, default: '', maxlength: 40 },
  applyUrl: {
    type: String,
    required: true,
    validate: {
      validator: (v) => /^https:\/\//i.test(String(v || '')),
      message: 'applyUrl must use https://',
    },
  },
  source: { type: String, default: 'Official Career Portal', maxlength: 120 },
  createdBy: { type: String, default: '' },
  active: { type: Boolean, default: true, index: true },
  lastVerifiedAt: { type: Date, default: Date.now },
}, { timestamps: true });
internshipSchema.index({ active: 1, createdAt: -1 });

// ── 4. JobApplication (Per-User Kanban Tracker) ───────────────────────────────
const VALID_APPLICATION_STAGES = [
  'Saved', 'Applied', 'Assessment', 'Shortlisted',
  'Interview', 'Offer', 'Rejected', 'Withdrawn',
];
const jobApplicationSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  internshipId: { type: String, default: '' },
  company: { type: String, required: true, trim: true, maxlength: 120 },
  role: { type: String, required: true, trim: true, maxlength: 120 },
  stage: { type: String, enum: VALID_APPLICATION_STAGES, default: 'Saved' },
  deadline: { type: String, default: '', maxlength: 40 },
  interviewDate: { type: String, default: '', maxlength: 40 },
  reminderNote: { type: String, default: '', maxlength: 300 },
  notes: { type: String, default: '', maxlength: 2000 },
  applyUrl: { type: String, default: '' },
  history: [{
    stage: { type: String, enum: VALID_APPLICATION_STAGES },
    at: { type: Date, default: Date.now },
  }],
}, { timestamps: true });
jobApplicationSchema.index({ userId: 1, updatedAt: -1 });

// ── 5. Contest & 6. ContestRegistration ───────────────────────────────────────
const contestSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, default: '', maxlength: 2000 },
  startsAt: { type: Date, required: true, index: true },
  endsAt: { type: Date, required: true },
  durationMinutes: { type: Number, default: 90, min: 15, max: 360 },
  problemIds: [{ type: String }],
  rated: { type: Boolean, default: false },
  status: { type: String, enum: ['scheduled', 'live', 'ended', 'cancelled'], default: 'scheduled' },
  editorial: { type: String, default: '' },
  createdBy: { type: String, default: '' },
}, { timestamps: true });

const contestRegistrationSchema = new mongoose.Schema({
  contestId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  score: { type: Number, default: 0 },
  penaltyMinutes: { type: Number, default: 0 },
  rank: { type: Number, default: null },
  registeredAt: { type: Date, default: Date.now },
}, { timestamps: true });
contestRegistrationSchema.index({ contestId: 1, userId: 1 }, { unique: true });

// ── 7. InterviewSession ───────────────────────────────────────────────────────
const interviewSessionSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  role: { type: String, default: 'Software Engineer', maxlength: 100 },
  roundType: { type: String, enum: ['dsa', 'technical', 'hr', 'behavioral', 'system_design'], default: 'dsa' },
  topic: { type: String, default: 'General', maxlength: 100 },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
  durationMinutes: { type: Number, default: 30, min: 10, max: 120 },
  mode: { type: String, enum: ['text', 'voice'], default: 'text' },
  problemTitle: { type: String, default: '' },
  transcriptConsent: { type: Boolean, default: false },
  transcript: [{
    role: { type: String, enum: ['user', 'assistant'] },
    content: { type: String, maxlength: 4000 },
    at: { type: Date, default: Date.now },
  }],
  codeSnapshot: { type: String, default: '', maxlength: 20000 },
  language: { type: String, default: 'JavaScript' },
  status: { type: String, enum: ['active', 'completed', 'abandoned'], default: 'active' },
  feedback: { type: mongoose.Schema.Types.Mixed, default: null },
  evaluationStatus: { type: String, enum: ['pending', 'completed', 'unavailable'], default: 'pending' },
  startedAt: { type: Date, default: Date.now },
  endedAt: { type: Date, default: null },
}, { timestamps: true });
interviewSessionSchema.index({ userId: 1, createdAt: -1 });

// ── 8. RefreshSession (Persistent Hashed Refresh Tokens + Family Reuse Detection)
const refreshSessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true, index: true },
  familyId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  email: { type: String, required: true },
  username: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  userAgent: { type: String, default: '', maxlength: 240 },
  ipHash: { type: String, default: '' },
  revokedAt: { type: Date, default: null },
  replacedByHash: { type: String, default: null },
  lastUsedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
}, { timestamps: true });

// ── 8b. AuthToken (Persistent Hashed One-Time Reset / Verify / OAuth State Tokens)
const authTokenSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true, index: true },
  purpose: { type: String, enum: ['reset', 'verify', 'oauth_state'], required: true, index: true },
  userId: { type: String, default: '', index: true },
  email: { type: String, default: '' },
  provider: { type: String, default: '' },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
}, { timestamps: true });

// ── 9. AssessmentAttempt (Placement Simulator) ────────────────────────────────
const assessmentAttemptSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  title: { type: String, required: true, maxlength: 160 },
  category: { type: String, default: 'full_placement', maxlength: 60 },
  durationMinutes: { type: Number, required: true, min: 5, max: 240 },
  startedAt: { type: Date, required: true, default: Date.now },
  expiresAt: { type: Date, required: true },
  submittedAt: { type: Date, default: null },
  status: { type: String, enum: ['in_progress', 'submitted', 'auto_submitted'], default: 'in_progress' },
  questions: [{
    questionId: String,
    section: { type: String, enum: ['cs', 'aptitude', 'verbal', 'sql', 'dsa'] },
    topic: String,
    prompt: String,
    options: [String],
    correctIndex: Number,
    explanation: String,
    pickedIndex: { type: Number, default: null },
    isCorrect: { type: Boolean, default: null },
  }],
  score: { type: Number, default: 0 },
  totalQuestions: { type: Number, default: 0 },
  percentage: { type: Number, default: 0 },
  sectionBreakdown: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });
assessmentAttemptSchema.index({ userId: 1, createdAt: -1 });

// ── 10. RoadmapProgress ───────────────────────────────────────────────────────
const roadmapProgressSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  roadmapId: { type: String, required: true, index: true },
  completedTopics: [{ type: String }],
  bookmarkedTopics: [{ type: String }],
  lastTopicId: { type: String, default: '' },
}, { timestamps: true });
roadmapProgressSchema.index({ userId: 1, roadmapId: 1 }, { unique: true });

// ── 11. UserNotebook ──────────────────────────────────────────────────────────
const userNotebookSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  topic: { type: String, default: 'General', maxlength: 80 },
  content: { type: String, default: '', maxlength: 20000 },
  tags: [{ type: String }],
  pinned: { type: Boolean, default: false },
}, { timestamps: true });
userNotebookSchema.index({ userId: 1, updatedAt: -1 });

// ── 12. Notification ──────────────────────────────────────────────────────────
const notificationSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  type: {
    type: String,
    enum: ['revision_due', 'application_deadline', 'assessment', 'security', 'system'],
    default: 'system',
  },
  title: { type: String, required: true, maxlength: 160 },
  message: { type: String, required: true, maxlength: 500 },
  link: { type: String, default: '' },
  read: { type: Boolean, default: false, index: true },
}, { timestamps: true });
notificationSchema.index({ userId: 1, createdAt: -1 });

// ── 13. LearningActivity ──────────────────────────────────────────────────────
const learningActivitySchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  activityType: {
    type: String,
    enum: ['dsa_submit', 'sql_submit', 'cs_quiz', 'aptitude_quiz', 'revision', 'interview', 'assessment', 'system_design', 'roadmap'],
    required: true,
    index: true,
  },
  referenceId: { type: String, default: '' },
  topic: { type: String, default: 'General' },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  occurredAt: { type: Date, default: Date.now, index: true },
}, { timestamps: true });
learningActivitySchema.index({ userId: 1, occurredAt: -1 });

// ── 14. MessageReport (Admin Moderation Persistence) ──────────────────────────
const messageReportSchema = new mongoose.Schema({
  messageId: { type: String, required: true, index: true },
  reportedBy: { type: String, required: true, index: true },
  reason: { type: String, default: 'Reported for review', maxlength: 400 },
  status: { type: String, enum: ['open', 'resolved', 'dismissed'], default: 'open', index: true },
  resolvedBy: { type: String, default: '' },
  resolutionNote: { type: String, default: '', maxlength: 400 },
}, { timestamps: true });

// ── 15. AuthAuditLog (Security Audit Trail) ───────────────────────────────────
const authAuditLogSchema = new mongoose.Schema({
  userId: { type: String, default: '', index: true },
  email: { type: String, default: '' },
  action: { type: String, required: true, index: true },
  success: { type: Boolean, default: true },
  ipHash: { type: String, default: '' },
  userAgent: { type: String, default: '', maxlength: 240 },
  details: { type: String, default: '', maxlength: 300 },
}, { timestamps: true });
authAuditLogSchema.index({ createdAt: -1 });

module.exports = {
  VALID_APPLICATION_STAGES,
  SQLSubmission: mongoose.models.SQLSubmission || mongoose.model('SQLSubmission', sqlSubmissionSchema),
  QuizAttempt: mongoose.models.QuizAttempt || mongoose.model('QuizAttempt', quizAttemptSchema),
  Internship: mongoose.models.Internship || mongoose.model('Internship', internshipSchema),
  JobApplication: mongoose.models.JobApplication || mongoose.model('JobApplication', jobApplicationSchema),
  Contest: mongoose.models.Contest || mongoose.model('Contest', contestSchema),
  ContestRegistration: mongoose.models.ContestRegistration || mongoose.model('ContestRegistration', contestRegistrationSchema),
  InterviewSession: mongoose.models.InterviewSession || mongoose.model('InterviewSession', interviewSessionSchema),
  RefreshSession: mongoose.models.RefreshSession || mongoose.model('RefreshSession', refreshSessionSchema),
  AuthToken: mongoose.models.AuthToken || mongoose.model('AuthToken', authTokenSchema),
  AssessmentAttempt: mongoose.models.AssessmentAttempt || mongoose.model('AssessmentAttempt', assessmentAttemptSchema),
  RoadmapProgress: mongoose.models.RoadmapProgress || mongoose.model('RoadmapProgress', roadmapProgressSchema),
  UserNotebook: mongoose.models.UserNotebook || mongoose.model('UserNotebook', userNotebookSchema),
  Notification: mongoose.models.Notification || mongoose.model('Notification', notificationSchema),
  LearningActivity: mongoose.models.LearningActivity || mongoose.model('LearningActivity', learningActivitySchema),
  MessageReport: mongoose.models.MessageReport || mongoose.model('MessageReport', messageReportSchema),
  AuthAuditLog: mongoose.models.AuthAuditLog || mongoose.model('AuthAuditLog', authAuditLogSchema),
};
