/**
 * NexQode API — composition root
 *
 * All routes live in ./routes, execution logic in ./services, auth in ./middleware.
 * Endpoints preserved from the original monolith (all paths unchanged):
 *   /signup /login /logout /me /admin/users
 *   /problems /problems/search /daily-challenge
 *   /user/* (bookmark, note, solve, badges, stats)
 *   /ai/chat /ai/interview
 *   /api/execute /api/submit /api/submission /api/submissions/me
 *   /api/analytics /api/leaderboard /api/message*
 */
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

// Refuse to start in production without a real JWT_SECRET
const KNOWN_WEAK_SECRETS = ['secret', 'mysecret', 'changeme', 'dev_secret', 'jwt_secret', 'password', '12345'];
if (process.env.NODE_ENV === 'production') {
  if (!process.env.JWT_SECRET) {
    console.error('FATAL: JWT_SECRET environment variable is not set. Refusing to start in production.');
    process.exit(1);
  }
  if (KNOWN_WEAK_SECRETS.includes((process.env.JWT_SECRET || '').toLowerCase())) {
    console.error('FATAL: JWT_SECRET is a known weak/default value. Set a strong random secret. Refusing to start in production.');
    process.exit(1);
  }
}

const app = express();

// ── Security middleware ──
app.use(helmet());
app.set("trust proxy", 1);

// CORS — allow configured dev origins (fallback to localhost dev servers)
const allowedOrigins = (process.env.CORS_ORIGINS ||
  "http://localhost:5173,http://localhost:3000,http://localhost:3001,http://localhost:5174")
  .split(",").map(o => o.trim());
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error("Not allowed by CORS"));
  },
  credentials: true,
}));

// Request body size limit — 128KB (blocks oversized payloads; code is max 64KB)
app.use(express.json({ limit: "128kb" }));

// Global rate limit (safety net): 100 req/min per IP
app.use(rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  message: { error: "Too many requests" },
}));

// MongoDB connect
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected");
    require('./jobs/contestScheduler').start();
  })
  .catch(err => console.log("MongoDB connection failed:", err.message));

const { protect } = require("./middleware/auth");
const User = require("./models/User");
const UserData = require("./models/UserData");
const Problem = require("./models/Problem");
const { router: executeRouter, Submission } = require("./routes/execute");

// Test route
app.get("/", (req, res) => res.json({ message: "NexQode API running ✅" }));

// ── Route mounts ──
app.use("/", require("./routes/auth"));
app.use("/", require("./routes/problems"));
app.use("/", require("./routes/ai"));
app.use("/api", executeRouter);
app.use("/api/message", require("./routes/messages"));
app.use('/api/revision', require('./routes/revision').router);
app.use('/api/placement', require('./routes/placement').router);
app.use('/api/profile', require('./routes/profile'));
app.use('/api/contests', require('./routes/contest'));
app.use('/api/notifications', require('./routes/notifications'));

// ── Daily challenge ──
app.get("/daily-challenge", async (req, res) => {
  try {
    const count = await Problem.countDocuments();
    if (count === 0) return res.status(404).json({ error: "No problems available" });
    const today = new Date();
    const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
    const index = seed % count;
    const problem = await Problem.findOne().skip(index).select("-hiddenTestCases");
    res.json(problem);
  } catch {
    res.status(500).json({ error: "Could not fetch daily challenge" });
  }
});

// ── Analytics ──
app.get("/api/analytics", protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const userData = await UserData.findOne({ userId });
    const totalSolved = userData?.solvedProblems?.length || 0;

    const twoWeeksAgo = new Date(); twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
    const dailySubs = await Submission.aggregate([
      { $match: { userId, createdAt: { $gte: twoWeeksAgo } } },
      { $group: { _id: { $dateToString: { format: "%b %d", date: "$createdAt" } }, solved: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    const langBreakdown = await Submission.aggregate([
      { $match: { userId } },
      { $group: { _id: "$language", value: { $sum: 1 } } },
    ]);

    const statusBreakdown = await Submission.aggregate([
      { $match: { userId } },
      { $group: { _id: "$status", value: { $sum: 1 } } },
    ]);

    res.json({
      totalSolved,
      easyCount: userData?.easyCount || 0,
      mediumCount: userData?.mediumCount || 0,
      hardCount: userData?.hardCount || 0,
      streak: userData?.streak || 0,
      dailyActivity: dailySubs.map(d => ({ day: d._id, solved: d.solved })),
      languageBreakdown: langBreakdown.map(l => ({ name: l._id || "Unknown", value: l.value })),
      statusBreakdown: statusBreakdown.map(s => ({ name: s._id || "Unknown", value: s.value })),
    });
  } catch {
    res.status(500).json({ error: "Analytics unavailable" });
  }
});

// ── Leaderboard ──
app.get("/api/leaderboard", async (req, res) => {
  try {
    const leaders = await UserData.find()
      .sort({ "solvedProblems.length": -1 })
      .limit(10)
      .lean();
    const userIds = leaders.map(l => l.userId);
    const users = await User.find({ _id: { $in: userIds } }).select("username email");
    const result = leaders.map((l, i) => {
      const user = users.find(u => u._id.toString() === l.userId);
      return { rank: i + 1, username: user?.username || "Anonymous", solved: l.solvedProblems?.length || 0, streak: l.streak || 0 };
    });
    res.json(result);
  } catch {
    res.status(500).json({ error: "Leaderboard unavailable" });
  }
});

// ── Global error handler — never leak stack traces ──
app.use((err, req, res, next) => {
  if (err?.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body too large" });
  }
  if (err?.message === "Not allowed by CORS") {
    return res.status(403).json({ error: "Origin not allowed" });
  }
  console.error("Unhandled error:", err.message);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`NexQode server started on port ${PORT}`);
});
