const mongoose = require("mongoose");

const userDataSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  bookmarks: [{ type: mongoose.Schema.Types.ObjectId, ref: "Problem" }],
  notes: [{
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: "Problem" },
    note: { type: String, default: "" },
    updatedAt: { type: Date, default: Date.now }
  }],
  solvedProblems: [{ type: mongoose.Schema.Types.ObjectId, ref: "Problem" }],
  easyCount: { type: Number, default: 0 },
  mediumCount: { type: Number, default: 0 },
  hardCount: { type: Number, default: 0 },
  badges: [{
    id: String,
    name: String,
    icon: String,
    description: String,
    earnedAt: { type: Date, default: Date.now }
  }],
  streak: { type: Number, default: 0 },
  lastSolvedDate: { type: Date },
  // Universal Coding Profile — consent-gated public sharing (Phase 1, additive)
  publicProfileEnabled: { type: Boolean, default: false },
  publicHandle: { type: String, default: null }
}, { timestamps: true });

module.exports = mongoose.model("UserData", userDataSchema);
