const express = require("express");
const router = express.Router();
const { z } = require("zod");
const Problem = require("../models/Problem");
const UserData = require("../models/UserData");
const { protect, adminOnly } = require("../middleware/auth");

// ── Badge definitions ──
const BADGES = [
  { id: "first_solve", name: "First Blood", icon: "🩸", description: "Solved your first problem!" },
  { id: "easy_5", name: "Warm Up", icon: "🔥", description: "Solved 5 Easy problems" },
  { id: "easy_20", name: "Easy Rider", icon: "🚀", description: "Solved 20 Easy problems" },
  { id: "medium_5", name: "Getting Serious", icon: "💪", description: "Solved 5 Medium problems" },
  { id: "medium_20", name: "Problem Crusher", icon: "⚡", description: "Solved 20 Medium problems" },
  { id: "hard_1", name: "Hard Mode", icon: "💎", description: "Solved your first Hard problem!" },
  { id: "hard_10", name: "Elite Coder", icon: "👑", description: "Solved 10 Hard problems" },
  { id: "streak_3", name: "On Fire", icon: "🔥", description: "3 day solving streak!" },
  { id: "streak_7", name: "Week Warrior", icon: "🗓", description: "7 day solving streak!" },
  { id: "streak_30", name: "Monthly Master", icon: "🏆", description: "30 day solving streak!" },
  { id: "bookmark_10", name: "Bookworm", icon: "📚", description: "Bookmarked 10 problems" },
  { id: "total_50", name: "Half Century", icon: "🎯", description: "Solved 50 problems total!" },
  { id: "total_100", name: "Centurion", icon: "💯", description: "Solved 100 problems total!" },
];

async function checkAndAwardBadges(userData) {
  const earned = userData.badges.map(b => b.id);
  const newBadges = [];
  const solved = userData.solvedProblems.length;

  const checks = [
    { id: "first_solve", condition: solved >= 1 },
    { id: "easy_5", condition: userData.easyCount >= 5 },
    { id: "easy_20", condition: userData.easyCount >= 20 },
    { id: "medium_5", condition: userData.mediumCount >= 5 },
    { id: "medium_20", condition: userData.mediumCount >= 20 },
    { id: "hard_1", condition: userData.hardCount >= 1 },
    { id: "hard_10", condition: userData.hardCount >= 10 },
    { id: "streak_3", condition: userData.streak >= 3 },
    { id: "streak_7", condition: userData.streak >= 7 },
    { id: "streak_30", condition: userData.streak >= 30 },
    { id: "bookmark_10", condition: userData.bookmarks.length >= 10 },
    { id: "total_50", condition: solved >= 50 },
    { id: "total_100", condition: solved >= 100 },
  ];

  for (const check of checks) {
    if (check.condition && !earned.includes(check.id)) {
      const badge = BADGES.find(b => b.id === check.id);
      if (badge) newBadges.push({ ...badge, earnedAt: new Date() });
    }
  }
  return newBadges;
}

// GET /problems — all problems, with optional ?limit= (max 2000, or limit=all for up to 2000)
router.get("/problems", async (req, res) => {
  try {
    const MAX_LIMIT = 2000;
    let limitParam = req.query.limit;
    let limit;
    if (limitParam === undefined || limitParam === "all") {
      limit = MAX_LIMIT;
    } else {
      const parsed = parseInt(limitParam, 10);
      limit = isNaN(parsed) || parsed < 1 ? 20 : Math.min(parsed, MAX_LIMIT);
    }
    const problems = await Problem.find().select("-hiddenTestCases").limit(limit);
    res.json(problems);
  } catch (err) {
    console.error("GET /problems error:", err.message);
    res.status(500).json({ error: "Error fetching problems" });
  }
});

// GET /problems/search
router.get("/problems/search", async (req, res) => {
  try {
    const { q = "", difficulty, tag, source } = req.query;
    const filter = {};
    if (q) filter.title = { $regex: q, $options: "i" };
    if (difficulty && difficulty !== "All") filter.difficulty = difficulty;
    if (tag) filter.tags = { $in: [tag] };
    if (source) filter.source = source;
    const problems = await Problem.find(filter).select("-hiddenTestCases").limit(100);
    res.json(problems);
  } catch {
    res.status(500).json({ error: "Error searching problems" });
  }
});

// GET /problems/:id — single problem (never expose hidden test cases)
router.get("/problems/:id", async (req, res) => {
  try {
    const problem = await Problem.findById(req.params.id).select("-hiddenTestCases");
    if (!problem) return res.status(404).json({ error: "Problem not found" });
    res.json(problem);
  } catch {
    res.status(500).json({ error: "Error fetching problem" });
  }
});

// POST /problems — admin only
router.post("/problems", protect, adminOnly, async (req, res) => {
  try {
    const problem = new Problem(req.body);
    await problem.save();
    res.status(201).json(problem);
  } catch (err) {
    res.status(500).json({ error: "Error creating problem", details: err.message });
  }
});

// ── User data routes ──

// POST /user/bookmark/:problemId
router.post("/user/bookmark/:problemId", protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const { problemId } = req.params;
    let userData = await UserData.findOne({ userId });
    if (!userData) userData = new UserData({ userId });
    const idx = userData.bookmarks.indexOf(problemId);
    if (idx === -1) userData.bookmarks.push(problemId);
    else userData.bookmarks.splice(idx, 1);
    const newBadges = await checkAndAwardBadges(userData);
    userData.badges.push(...newBadges);
    await userData.save();
    res.json({ bookmarks: userData.bookmarks, newBadges });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /user/bookmarks
router.get("/user/bookmarks", protect, async (req, res) => {
  try {
    const userData = await UserData.findOne({ userId: req.user.id }).populate("bookmarks");
    res.json(userData?.bookmarks || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /user/note/:problemId
router.post("/user/note/:problemId", protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const { problemId } = req.params;
    const { note } = req.body;
    if (typeof note !== "string") return res.status(400).json({ error: "Note must be a string" });
    let userData = await UserData.findOne({ userId });
    if (!userData) userData = new UserData({ userId });
    const existing = userData.notes.find(n => n.problemId.toString() === problemId);
    if (existing) { existing.note = note; existing.updatedAt = new Date(); }
    else userData.notes.push({ problemId, note });
    await userData.save();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /user/note/:problemId
router.get("/user/note/:problemId", protect, async (req, res) => {
  try {
    const userData = await UserData.findOne({ userId: req.user.id });
    const note = userData?.notes.find(n => n.problemId.toString() === req.params.problemId);
    res.json({ note: note?.note || "" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /user/solve/:problemId
router.post("/user/solve/:problemId", protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const { problemId } = req.params;
    let userData = await UserData.findOne({ userId });
    if (!userData) userData = new UserData({ userId });
    if (!userData.solvedProblems.includes(problemId)) {
      userData.solvedProblems.push(problemId);
    }
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const last = userData.lastSolvedDate ? new Date(userData.lastSolvedDate) : null;
    if (last) last.setHours(0, 0, 0, 0);
    const diff = last ? (today - last) / (1000 * 60 * 60 * 24) : null;
    if (!last || diff > 1) userData.streak = 1;
    else if (diff === 1) userData.streak += 1;
    userData.lastSolvedDate = new Date();
    const allSolved = await Problem.find({ _id: { $in: userData.solvedProblems } });
    userData.easyCount = allSolved.filter(p => p.difficulty === "Easy").length;
    userData.mediumCount = allSolved.filter(p => p.difficulty === "Medium").length;
    userData.hardCount = allSolved.filter(p => p.difficulty === "Hard").length;
    const newBadges = await checkAndAwardBadges(userData);
    userData.badges.push(...newBadges);
    await userData.save();
    res.json({ solved: userData.solvedProblems.length, streak: userData.streak, newBadges, badges: userData.badges });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /user/badges
router.get("/user/badges", protect, async (req, res) => {
  try {
    const userData = await UserData.findOne({ userId: req.user.id });
    res.json({ badges: userData?.badges || [], allBadges: BADGES });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /user/stats
router.get("/user/stats", protect, async (req, res) => {
  try {
    const userData = await UserData.findOne({ userId: req.user.id });
    res.json({
      solved:      userData?.solvedProblems?.length || 0,
      streak:      userData?.streak || 0,
      badges:      userData?.badges || [],
      bookmarks:   userData?.bookmarks?.length || 0,
      easyCount:   userData?.easyCount || 0,
      mediumCount: userData?.mediumCount || 0,
      hardCount:   userData?.hardCount || 0,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
