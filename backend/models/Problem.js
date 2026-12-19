const mongoose = require("mongoose");

// ── Test case sub-schema ──────────────────────────────────────────────────────
const testCaseSchema = new mongoose.Schema({
  input:          { type: String, default: "" },
  expectedOutput: { type: String, default: "" },
  isHidden:       { type: Boolean, default: false },
  comparisonMode: {
    type: String,
    enum: ["exact", "tokens", "float", "unordered_lines"],
    default: "exact",
  },
}, { _id: false });

// ── Example sub-schema ────────────────────────────────────────────────────────
const exampleSchema = new mongoose.Schema({
  input:       { type: String, default: "" },
  output:      { type: String, default: "" },
  explanation: { type: String, default: "" },
}, { _id: false });

// ── Main Problem schema ───────────────────────────────────────────────────────
const problemSchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true },
  difficulty:  { type: String, enum: ["Easy", "Medium", "Hard"], required: true },
  description: { type: String, required: true },
  tags:        [{ type: String }],
  patterns:    [{ type: String }],
  companies:   [{ type: String }],
  source:      { type: String, default: "LeetCode" },

  // Verified source provenance metadata (never guessed URLs)
  sourcePlatform:     { type: String, default: "" },
  sourceProblemId:    { type: String, default: "" },
  sourceUrl:          { type: String, default: "" },
  canonicalProblemId: { type: String, default: "" },
  contentProvenance:  {
    type: String,
    enum: ["original", "public_link_only", "community_curated", "legacy_seed", ""],
    default: "legacy_seed",
  },
  lastVerifiedAt:     { type: Date, default: null },

  // Complexity targets
  timeComplexity:  { type: String, default: "O(n)" },
  spaceComplexity: { type: String, default: "O(1)" },

  // Standardized online judge contract
  inputFormat:     { type: String, default: "" },
  outputFormat:    { type: String, default: "" },
  judgeFormat:     { type: String, enum: ["stdin_stdout", "function_harness"], default: "stdin_stdout" },
  harnessConfig:   { type: mongoose.Schema.Types.Mixed, default: null },
  timeLimitMs:     { type: Number, default: 5000 },
  memoryLimitKb:   { type: Number, default: 128000 },
  comparisonMode:  {
    type: String,
    enum: ["exact", "tokens", "float", "unordered_lines"],
    default: "exact",
  },
  validationStatus: {
    type: String,
    enum: ["unverified", "pending", "validated", "failed", "external_reference_only"],
    default: "unverified",
  },

  // Single-string hint (legacy) — kept for backward compat with old seed data
  hint:     { type: String, default: "" },
  // Preferred: array of progressive hints
  hints:    [{ type: String }],

  approach:  { type: String, default: "" },
  editorial: { type: String, default: "" },

  // Reference solutions (not exposed on public GET)
  solution: { type: String, default: "" },
  solutions: {
    javascript: { type: String, default: "" },
    python:     { type: String, default: "" },
    cpp:        { type: String, default: "" },
    java:       { type: String, default: "" },
  },

  // Starter code shown to users
  starterCode: {
    javascript: { type: String, default: "" },
    python:     { type: String, default: "" },
    cpp:        { type: String, default: "" },
    java:       { type: String, default: "" },
  },

  // Visible examples shown in description panel
  examples: [exampleSchema],

  // Constraints listed under description
  constraints: [{ type: String }],

  // Test cases: mix of public (isHidden: false) and hidden (isHidden: true)
  // Hidden test cases and reference solutions are NEVER sent to the client via
  // the public GET /problems/:id route — they are stripped server-side.
  testCases: [testCaseSchema],
}, { timestamps: true });

module.exports = mongoose.model("Problem", problemSchema);
