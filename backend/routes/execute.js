const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const { z } = require("zod");
const { protect } = require("../middleware/auth");
const { execute, judgeTestCases } = require("../services/execution");
const Problem = require("../models/Problem");
const mongoose = require("mongoose");

// Rate limit: 10 requests/minute per user
const execLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: "Too many execution requests. Please wait a minute." },
  keyGenerator: (req) => req.user?.id || req.headers["x-forwarded-for"] || "anon",
  validate: { xForwardedForHeader: false },
  standardHeaders: true,
  legacyHeaders: false,
});

// Submission model (defined here, used here and potentially exported)
const submissionSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  problemId: { type: mongoose.Schema.Types.ObjectId, ref: "Problem" },
  code: String,
  language: String,
  status: String,
  runtime: String,
  memory: String,
  testsPassed: Number,
  testsTotal: Number,
  verdict: String,
}, { timestamps: true });

const Submission = mongoose.models.Submission ||
  mongoose.model("Submission", submissionSchema);

// ── Zod schemas ──
const executeSchema = z.object({
  code:     z.string().min(1).max(65536),
  language: z.enum(["python", "python3", "javascript", "js", "cpp", "c++", "java"]),
  stdin:    z.string().max(16384).optional().default(""),
  problemId: z.string().optional(),
});

const submitSchema = z.object({
  code:      z.string().min(1).max(65536),
  language:  z.enum(["python", "python3", "javascript", "js", "cpp", "c++", "java"]),
  problemId: z.string().min(1),
});

// POST /api/execute — run code with optional stdin, return raw stdout/stderr
router.post("/execute", protect, execLimiter, async (req, res) => {
  const parsed = executeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
  }

  const { code, language, stdin } = parsed.data;

  try {
    const result = await execute({ code, language, stdin });
    res.json({
      status:        result.status,
      stdout:        result.stdout,
      stderr:        result.stderr,
      compileOutput: result.compileOutput,
      time:          result.time,
      memory:        result.memory,
    });
  } catch {
    res.status(500).json({ error: "Code execution failed. Please try again." });
  }
});

// POST /api/submit — run code against test cases, return verdict
router.post("/submit", protect, execLimiter, async (req, res) => {
  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
  }

  const { code, language, problemId } = parsed.data;

  let problem;
  try {
    problem = await Problem.findById(problemId);
  } catch {
    return res.status(400).json({ error: "Invalid problem ID" });
  }
  if (!problem) return res.status(404).json({ error: "Problem not found" });

  // Gather all test cases (sample + hidden)
  const testCases = [
    ...(problem.sampleTestCases || []).map(tc => ({ ...tc.toObject(), hidden: false })),
    ...(problem.hiddenTestCases || []).map(tc => ({ ...tc.toObject(), hidden: true })),
  ];

  if (testCases.length === 0) {
    // No test cases defined — just run code and return raw output
    const result = await execute({ code, language, stdin: "" });
    return res.json({
      verdict: result.status === "Success" ? "Accepted" : result.status,
      results: [],
      time: result.time,
      memory: result.memory,
      stdout: result.stdout,
      stderr: result.stderr,
      compileOutput: result.compileOutput,
    });
  }

  try {
    const { results, verdict } = await judgeTestCases({ code, language, testCases });

    const passed = results.filter(r => r.status === "Accepted").length;
    const totalTime = results
      .map(r => parseFloat(r.time) || 0)
      .reduce((a, b) => a + b, 0)
      .toFixed(3);

    // Save submission to DB
    try {
      await Submission.create({
        userId:      req.user.id,
        problemId,
        code,
        language,
        status:      verdict,
        verdict,
        runtime:     totalTime + "s",
        memory:      null,
        testsPassed: passed,
        testsTotal:  testCases.length,
      });
    } catch {
      // Non-fatal: submission save failed, still return result
    }

    res.json({
      verdict,
      testsPassed: passed,
      testsTotal:  testCases.length,
      time:        totalTime + "s",
      memory:      null,
      results,     // per-test: status, stdout, stderr, expectedOutput (hidden tests: no expectedOutput)
    });
  } catch {
    res.status(500).json({ error: "Submission processing failed. Please try again." });
  }
});

// GET /api/submissions/me — recent submissions for current user
router.get("/submissions/me", protect, async (req, res) => {
  try {
    const subs = await Submission.find({ userId: req.user.id })
      .populate("problemId", "title difficulty")
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(subs);
  } catch {
    res.status(500).json({ error: "Failed to fetch submissions" });
  }
});

// POST /api/submission — legacy single-submission save (preserve existing frontend usage)
router.post('/submission', protect, async (req, res) => {
  try {
    const { problemId, code, language, runtime, memory } = req.body;
    const sub = await Submission.create({
      userId: req.user.id, problemId, code, language,
      status: 'Pending', // server-assigned; use POST /api/submit for judged verdicts
      runtime, memory,
    });
    res.status(201).json(sub);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = { router, Submission };
