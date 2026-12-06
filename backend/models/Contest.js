const mongoose = require("mongoose");

const solvedProblemSchema = new mongoose.Schema({
  problemId: { type: mongoose.Schema.Types.ObjectId, ref: "Problem" },
  points: { type: Number },
  solvedAt: { type: Date },
  attempts: { type: Number, default: 1 },
}, { _id: false });

const leaderboardEntrySchema = new mongoose.Schema({
  userId: { type: String },
  username: { type: String },
  totalScore: { type: Number, default: 0 },
  totalTime: { type: Number, default: 0 },
  solvedProblems: [solvedProblemSchema],
  rank: { type: Number },
}, { _id: false });

const registrationSchema = new mongoose.Schema({
  userId: { type: String },
  registeredAt: { type: Date, default: Date.now },
}, { _id: false });

const submissionSchema = new mongoose.Schema({
  userId: { type: String },
  problemId: { type: mongoose.Schema.Types.ObjectId },
  verdict: { type: String },
  language: { type: String },
  submittedAt: { type: Date, default: Date.now },
}, { _id: false });

const contestSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  duration: { type: Number, default: 90 },
  problems: [{
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: "Problem" },
    points: { type: Number },
    order: { type: Number },
  }],
  status: { type: String, enum: ["upcoming", "live", "ended"], default: "upcoming" },
  registrations: [registrationSchema],
  leaderboard: [leaderboardEntrySchema],
  submissions: [submissionSchema],
  contestNumber: { type: Number },
});

contestSchema.index({ startTime: 1, status: 1 });

contestSchema.pre("save", async function (next) {
  if (this.isNew && !this.contestNumber) {
    const count = await this.constructor.countDocuments();
    this.contestNumber = count + 1;
  }
  next();
});

module.exports = mongoose.model("Contest", contestSchema);
