const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const { protect, adminOnly } = require("../middleware/auth");
const Contest = require("../models/Contest");
const Problem = require("../models/Problem");
const { judgeTestCases } = require("../services/execution");

// Optional auth — sets req.user if valid token present, always continues
const optionalAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (token) {
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      // invalid token — just leave req.user unset
    }
  }
  next();
};

// GET /api/contests — paginated list
router.get("/", optionalAuth, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(20, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const [contests, total] = await Promise.all([
      Contest.find().sort({ startTime: -1 }).skip(skip).limit(limit).lean(),
      Contest.countDocuments(),
    ]);

    const userId = req.user?.id;
    const result = contests.map((c) => ({
      id: c._id,
      title: c.title,
      startTime: c.startTime,
      endTime: c.endTime,
      duration: c.duration,
      status: c.status,
      contestNumber: c.contestNumber,
      problemCount: c.problems ? c.problems.length : 0,
      registrationCount: c.registrations ? c.registrations.length : 0,
      userRegistered: userId
        ? (c.registrations || []).some((r) => r.userId === userId)
        : false,
    }));

    res.json({ contests: result, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: "Could not fetch contests" });
  }
});

// GET /api/contests/upcoming — first upcoming or live contest
router.get("/upcoming", optionalAuth, async (req, res) => {
  try {
    const contest = await Contest.findOne({ status: { $in: ["upcoming", "live"] } })
      .sort({ startTime: 1 })
      .lean();
    if (!contest) return res.status(404).json({ error: "No upcoming contest" });
    res.json(contest);
  } catch (err) {
    res.status(500).json({ error: "Could not fetch upcoming contest" });
  }
});

// GET /api/contests/:id — single contest detail
router.get("/:id", optionalAuth, async (req, res) => {
  try {
    const contest = await Contest.findById(req.params.id).lean();
    if (!contest) return res.status(404).json({ error: "Contest not found" });

    const userId = req.user?.id;
    const userRegistered = userId
      ? (contest.registrations || []).some((r) => r.userId === userId)
      : false;

    let problems = contest.problems || [];

    // Populate problem fields only if contest is not upcoming and user is registered
    if (contest.status !== "upcoming" && userRegistered) {
      problems = await Promise.all(
        problems.map(async (p) => {
          const prob = await Problem.findById(p.problemId).select("title difficulty").lean();
          return {
            problemId: p.problemId,
            points: p.points,
            order: p.order,
            title: prob?.title,
            difficulty: prob?.difficulty,
          };
        })
      );
    }

    res.json({
      ...contest,
      problems,
      userRegistered,
      registrationCount: (contest.registrations || []).length,
      // never send internal submissions array to clients
      submissions: undefined,
    });
  } catch (err) {
    res.status(500).json({ error: "Could not fetch contest" });
  }
});

// POST /api/contests/:id/register
router.post("/:id/register", protect, async (req, res) => {
  try {
    const contest = await Contest.findById(req.params.id);
    if (!contest) return res.status(404).json({ error: "Contest not found" });
    if (contest.status !== "upcoming") {
      return res.status(400).json({ error: "Registration is closed for this contest" });
    }
    const alreadyRegistered = contest.registrations.some((r) => r.userId === req.user.id);
    if (alreadyRegistered) {
      return res.status(400).json({ error: "Already registered" });
    }
    contest.registrations.push({ userId: req.user.id, registeredAt: new Date() });
    await contest.save();
    res.json({ message: "Registered successfully" });
  } catch (err) {
    res.status(500).json({ error: "Could not register" });
  }
});

// GET /api/contests/:id/leaderboard
router.get("/:id/leaderboard", optionalAuth, async (req, res) => {
  try {
    const contest = await Contest.findById(req.params.id).lean();
    if (!contest) return res.status(404).json({ error: "Contest not found" });

    let leaderboard = [...(contest.leaderboard || [])];

    // Sort: totalScore desc, totalTime asc
    leaderboard.sort((a, b) =>
      b.totalScore !== a.totalScore ? b.totalScore - a.totalScore : a.totalTime - b.totalTime
    );

    // Limit to 20 entries if contest is live
    if (contest.status === "live") {
      leaderboard = leaderboard.slice(0, 20);
    }

    // Format totalTime as MM:SS
    const formatted = leaderboard.map((entry, idx) => {
      const mins = Math.floor(entry.totalTime / 60);
      const secs = entry.totalTime % 60;
      const timeStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
      return {
        rank: entry.rank || idx + 1,
        userId: entry.userId,
        username: entry.username,
        totalScore: entry.totalScore,
        totalTime: timeStr,
        solvedCount: (entry.solvedProblems || []).length,
      };
    });

    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: "Could not fetch leaderboard" });
  }
});

// POST /api/contests/:id/submit
router.post("/:id/submit", protect, async (req, res) => {
  try {
    const { problemId, code, language } = req.body;
    if (!problemId || !code || !language) {
      return res.status(400).json({ error: "problemId, code, and language are required" });
    }

    const contest = await Contest.findById(req.params.id);
    if (!contest) return res.status(404).json({ error: "Contest not found" });
    if (contest.status !== "live") {
      return res.status(400).json({ error: "Contest is not live" });
    }

    const userId = req.user.id;
    const userRegistered = contest.registrations.some((r) => r.userId === userId);
    if (!userRegistered) {
      return res.status(403).json({ error: "You are not registered for this contest" });
    }

    // Rate limit: max 5 submissions per problem per user
    const recentSubs = contest.submissions.filter(
      (s) => s.userId === userId && s.problemId.toString() === problemId
    );
    if (recentSubs.length >= 5) {
      return res.status(429).json({ error: "Submission limit reached for this problem (max 5)" });
    }

    const contestProblem = contest.problems.find((p) => p.problemId.toString() === problemId);
    if (!contestProblem) {
      return res.status(404).json({ error: "Problem not found in this contest" });
    }

    const problem = await Problem.findById(problemId).select("sampleTestCases");
    if (!problem) return res.status(404).json({ error: "Problem not found" });

    // Judge against sample test cases
    const { verdict } = await judgeTestCases({ code, language, testCases: problem.sampleTestCases });

    const accepted = verdict === "Accepted";
    const scoreEarned = accepted ? contestProblem.points : 0;

    // Record submission
    contest.submissions.push({
      userId,
      problemId,
      verdict,
      language,
      submittedAt: new Date(),
    });

    // Update leaderboard atomically
    const startTime = contest.startTime.getTime();
    const elapsedSeconds = Math.floor((Date.now() - startTime) / 1000);

    const leaderboardEntry = contest.leaderboard.find((e) => e.userId === userId);

    if (accepted) {
      const alreadySolved = leaderboardEntry
        ? leaderboardEntry.solvedProblems.some((sp) => sp.problemId.toString() === problemId)
        : false;

      if (!alreadySolved) {
        if (leaderboardEntry) {
          leaderboardEntry.totalScore += scoreEarned;
          leaderboardEntry.totalTime += elapsedSeconds;
          leaderboardEntry.solvedProblems.push({
            problemId,
            points: scoreEarned,
            solvedAt: new Date(),
            attempts: recentSubs.length + 1,
          });
        } else {
          contest.leaderboard.push({
            userId,
            username: req.user.username || userId,
            totalScore: scoreEarned,
            totalTime: elapsedSeconds,
            solvedProblems: [{
              problemId,
              points: scoreEarned,
              solvedAt: new Date(),
              attempts: recentSubs.length + 1,
            }],
          });
        }
      }
    } else if (!leaderboardEntry) {
      // Ensure user appears on leaderboard even with 0 score
      contest.leaderboard.push({
        userId,
        username: req.user.username || userId,
        totalScore: 0,
        totalTime: 0,
        solvedProblems: [],
      });
    }

    // Recalculate ranks
    contest.leaderboard.sort((a, b) =>
      b.totalScore !== a.totalScore ? b.totalScore - a.totalScore : a.totalTime - b.totalTime
    );
    contest.leaderboard.forEach((e, i) => { e.rank = i + 1; });

    await contest.save();

    const updatedEntry = contest.leaderboard.find((e) => e.userId === userId);
    res.json({
      verdict,
      scoreEarned,
      totalScore: updatedEntry?.totalScore || 0,
      rank: updatedEntry?.rank || null,
    });
  } catch (err) {
    console.error("Contest submit error:", err.message);
    res.status(500).json({ error: "Could not process submission" });
  }
});

// GET /api/contests/:id/my-submissions
router.get("/:id/my-submissions", protect, async (req, res) => {
  try {
    const contest = await Contest.findById(req.params.id).lean();
    if (!contest) return res.status(404).json({ error: "Contest not found" });
    const mine = (contest.submissions || []).filter((s) => s.userId === req.user.id);
    res.json(mine);
  } catch (err) {
    res.status(500).json({ error: "Could not fetch submissions" });
  }
});

// POST /api/contests — admin: create contest
router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const contest = new Contest(req.body);
    await contest.save();
    res.status(201).json(contest);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
