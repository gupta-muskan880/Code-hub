const mongoose = require("mongoose");

const testCaseSchema = new mongoose.Schema({
  input:          { type: String, default: "" },
  expectedOutput: { type: String, default: "" },
  explanation:    { type: String, default: "" },
}, { _id: false });

const problemSchema = new mongoose.Schema({
  title:          { type: String, required: true },
  difficulty:     { type: String, enum: ["Easy", "Medium", "Hard"], required: true },
  description:    { type: String, required: true },
  tags:           [{ type: String }],
  source:         { type: String, default: "NexQode" },
  timeComplexity: { type: String, default: "O(n)" },
  spaceComplexity: { type: String, default: "O(1)" },
  hint:           { type: String, default: "" },
  approach:       { type: String, default: "" },
  // Visible sample test cases (sent to frontend, shown in problem description)
  sampleTestCases: [testCaseSchema],
  // Hidden test cases (NEVER sent to frontend, used for judging only)
  hiddenTestCases: [testCaseSchema],
}, { timestamps: true });

module.exports = mongoose.model("Problem", problemSchema);
