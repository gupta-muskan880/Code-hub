const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const { z } = require("zod");
const User = require("../models/User");
const { protect, adminOnly } = require("../middleware/auth");

// Auth rate limit: 5 attempts/min per IP
const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { message: "Too many auth attempts. Please wait a minute." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Zod schemas — block $ operators (NoSQL injection prevention)
const signupSchema = z.object({
  username: z.string().min(2).max(32).regex(/^[a-zA-Z0-9_]+$/, "Alphanumeric and underscore only"),
  email:    z.string().email().max(255),
  password: z.string().min(6).max(128),
});

const loginSchema = z.object({
  email:    z.string().email().max(255),
  password: z.string().min(1).max(128),
});

const generateToken = (user) =>
  jwt.sign(
    { id: user._id, email: user.email, role: user.role, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );

// POST /signup
router.post("/signup", authLimiter, async (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid input", details: parsed.error.flatten() });
  }
  try {
    const { username, email, password } = parsed.data;
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: "Email already registered" });
    const user = new User({ username, email, password, role: "user" });
    await user.save();
    const token = generateToken(user);
    res.status(201).json({
      token,
      user: { id: user._id, username: user.username, email: user.email, role: user.role },
    });
  } catch {
    res.status(500).json({ message: "Signup failed" });
  }
});

// POST /login
router.post("/login", authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid input" });
  }
  try {
    const { email, password } = parsed.data;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: "Invalid email or password" });
    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ message: "Invalid email or password" });
    const token = generateToken(user);
    res.json({
      token,
      user: { id: user._id, username: user.username, email: user.email, role: user.role },
    });
  } catch {
    res.status(500).json({ message: "Login failed" });
  }
});

// POST /logout
router.post("/logout", (req, res) => {
  res.json({ message: "Logged out successfully" });
});

// GET /me
router.get("/me", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    res.json(user);
  } catch {
    res.status(500).json({ message: "Error fetching user" });
  }
});

// GET /admin/users
router.get("/admin/users", protect, adminOnly, async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch {
    res.status(500).json({ message: "Error fetching users" });
  }
});

module.exports = router;
