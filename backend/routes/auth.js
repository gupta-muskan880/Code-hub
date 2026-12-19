const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const { isDBConnected, isProdFallbackBlocked, getFallbackStore, saveFallbackStore } = require('../db');
const { validateSignup, validateLogin } = require('../middleware/validate');
const { createEmptyUserData } = require('../utils/badges');

const isProd = () => process.env.NODE_ENV === 'production';

// JWT_SECRET: fail fast in production; allow dev fallback with loud warning only outside production
let JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.includes('your_very_long_random')) {
  if (isProd()) {
    throw new Error('CRITICAL SECURITY ERROR: JWT_SECRET must be set to a strong secret in production.');
  }
  JWT_SECRET = 'codehub_super_secret_jwt_key_2026_dev';
  console.warn(
    '⚠️  WARNING: JWT_SECRET is not set in environment variables. ' +
    'Using a development-only secret. Set JWT_SECRET in your .env file before deploying!'
  );
}

const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
  if (!token) return res.status(401).json({ message: 'No token, unauthorized' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};

const optionalProtect = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
  if (token) {
    try {
      req.user = jwt.verify(token, JWT_SECRET);
    } catch (e) {}
  }
  next();
};

const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin access required' });
  next();
};

const VALID_EXPIRY_PATTERN = /^\d+[smhd]$|^\d+$/;

const generateToken = (user) => {
  const expiresIn = (process.env.JWT_EXPIRES_IN && VALID_EXPIRY_PATTERN.test(process.env.JWT_EXPIRES_IN))
    ? process.env.JWT_EXPIRES_IN
    : '24h';
  return jwt.sign(
    { id: user._id || user.id, email: user.email, role: user.role, username: user.username },
    JWT_SECRET,
    { expiresIn }
  );
};

router.post('/signup', validateSignup, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
    }
    // SECURITY: Never accept role from request body — self-registered users are always 'user'.
    const { username, email, password } = req.body;
    const cleanEmail = email.toLowerCase().trim();

    if (isDBConnected()) {
      const exists = await User.findOne({ email: cleanEmail });
      if (exists) return res.status(400).json({ message: 'Email already registered' });
      const user = new User({ username: username.trim(), email: cleanEmail, password, role: 'user' });
      await user.save();
      const token = generateToken(user);
      return res.status(201).json({
        token,
        user: { id: user._id, username: user.username, email: user.email, role: user.role }
      });
    }

    const store = getFallbackStore();
    if (store.users.some(u => u.email.toLowerCase() === cleanEmail)) {
      return res.status(400).json({ message: 'Email already registered' });
    }
    const newUser = {
      _id: 'user_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      username: username.trim(),
      email: cleanEmail,
      passwordHash: bcrypt.hashSync(password, 12),
      role: 'user',
      createdAt: new Date().toISOString()
    };
    store.users.push(newUser);
    store.userData[newUser._id] = createEmptyUserData(newUser._id);
    saveFallbackStore();
    const token = generateToken(newUser);
    res.status(201).json({
      token,
      user: { id: newUser._id, username: newUser.username, email: newUser.email, role: newUser.role }
    });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ message: isProd() ? 'Signup failed' : err.message });
  }
});

router.post('/login', validateLogin, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
    }
    const { email, password } = req.body;
    const cleanEmail = email.toLowerCase().trim();

    if (isDBConnected()) {
      const user = await User.findOne({ email: cleanEmail });
      if (!user) return res.status(401).json({ message: 'Invalid email or password' });
      const isMatch = await user.comparePassword(password);
      if (!isMatch) return res.status(401).json({ message: 'Invalid email or password' });
      const token = generateToken(user);
      return res.json({
        token,
        user: { id: user._id, username: user.username, email: user.email, role: user.role }
      });
    }

    const store = getFallbackStore();
    const user = store.users.find(u => u.email.toLowerCase() === cleanEmail);
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });
    const isMatch = bcrypt.compareSync(password, user.passwordHash);
    if (!isMatch) return res.status(401).json({ message: 'Invalid email or password' });
    const token = generateToken(user);
    res.json({
      token,
      user: { id: user._id, username: user.username, email: user.email, role: user.role }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: isProd() ? 'Login failed' : err.message });
  }
});

router.post('/logout', (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

router.get('/me', protect, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
    }
    if (isDBConnected()) {
      const user = await User.findById(req.user.id).select('-password');
      if (!user) return res.status(404).json({ message: 'User not found' });
      return res.json(user);
    }
    const store = getFallbackStore();
    const user = store.users.find(u => u._id === req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const { passwordHash, ...safeUser } = user;
    res.json(safeUser);
  } catch (err) {
    res.status(500).json({ message: isProd() ? 'Error fetching user' : err.message });
  }
});

router.get('/admin/users', protect, adminOnly, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
    }
    if (isDBConnected()) {
      const users = await User.find().select('-password');
      return res.json(users);
    }
    const store = getFallbackStore();
    res.json(store.users.map(({ passwordHash, ...u }) => u));
  } catch (err) {
    res.status(500).json({ message: isProd() ? 'Error fetching users' : err.message });
  }
});

module.exports = { router, protect, optionalProtect, adminOnly, JWT_SECRET };
