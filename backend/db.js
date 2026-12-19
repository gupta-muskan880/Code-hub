const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const Problem = require('./models/Problem');
const User = require('./models/User');
const UserData = require('./models/UserData');

const seedData = require('./seedData.json');

let isConnected = false;
const isProduction = () => process.env.NODE_ENV === 'production';
const isProdFallbackBlocked = () => isProduction() && !isConnected;

async function initDB() {
  const mongoUri = process.env.MONGO_URI || (!isProduction() ? 'mongodb://127.0.0.1:27017/codehub' : '');
  if (isProduction() && !mongoUri) {
    console.error('❌ CRITICAL: MONGO_URI is required in production. Refusing to fall back to local_db.json.');
    isConnected = false;
    return;
  }
  console.log('Connecting to MongoDB Atlas / URI...');
  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 3500 });
    isConnected = true;
    console.log('✅ MongoDB Connected successfully!');
    await seedProblemsIfEmpty();
  } catch (err) {
    console.warn('⚠️ MongoDB Atlas connection warning:', err.message);
    if (isProduction()) {
      console.error('❌ CRITICAL: MongoDB unreachable in production. Silent JSON fallback is disabled; DB-backed endpoints will return 503.');
      isConnected = false;
      return;
    }
    try {
      await mongoose.connect('mongodb://127.0.0.1:27017/codehub', { serverSelectionTimeoutMS: 2000 });
      isConnected = true;
      console.log('✅ Local MongoDB Connected!');
      await seedProblemsIfEmpty();
    } catch (localErr) {
      console.log('🔄 Running in Development Fallback Mode (local_db.json — disabled in production)');
      isConnected = false;
      initFallbackData();
    }
  }
}

async function seedProblemsIfEmpty() {
  try {
    const count = await Problem.countDocuments();
    if (count === 0) {
      console.log('🌱 Seeding database with ' + seedData.length + ' problems...');
      await Problem.insertMany(seedData);
      console.log('✅ Seed complete!');
    } else if (count < seedData.length) {
      const existingDocs = await Problem.find({}, 'title').lean();
      const existingTitles = new Set(existingDocs.map(p => (p.title || '').toLowerCase()));
      const missing = seedData.filter(p => !existingTitles.has((p.title || '').toLowerCase()));
      if (missing.length > 0) {
        console.log('🌱 Syncing ' + missing.length + ' new problems into MongoDB...');
        await Problem.insertMany(missing);
        console.log('✅ Sync complete!');
      }
    } else {
      console.log('ℹ️ Database has ' + count + ' problems.');
    }
  } catch (err) {
    console.error('Seeding error:', err.message);
  }
}

const fallbackFilePath = process.env.LOCAL_DB_PATH
  ? path.resolve(process.env.LOCAL_DB_PATH)
  : path.join(__dirname, 'local_db.json');

const devSeedUsers = isProduction()
  ? []
  : [
      {
        _id: 'user_admin_1',
        username: 'AlexDev',
        email: 'alex@codehub.dev',
        passwordHash: bcrypt.hashSync('password123', 10),
        role: 'admin',
        createdAt: new Date().toISOString()
      }
    ];

let fallbackStore = {
  users: devSeedUsers,
  problems: seedData.map((p, idx) => ({ ...p, _id: 'prob_' + (idx + 1) })),
  userData: {
    'user_admin_1': {
      userId: 'user_admin_1',
      bookmarks: ['prob_1', 'prob_2'],
      notes: [{ problemId: 'prob_1', note: 'Use Map for O(n) optimal single pass', updatedAt: new Date().toISOString() }],
      solvedProblems: ['prob_1', 'prob_2', 'prob_4'],
      easyCount: 3,
      mediumCount: 0,
      hardCount: 0,
      badges: [
        { id: 'first_solve', name: 'First Blood', icon: '🩸', description: 'Solved your first problem!', earnedAt: new Date().toISOString() },
        { id: 'streak_3', name: 'On Fire', icon: '🔥', description: '3 day solving streak!', earnedAt: new Date().toISOString() }
      ],
      streak: 3,
      lastSolvedDate: new Date().toISOString()
    }
  },
  submissions: [
    {
      _id: 'sub_1',
      userId: 'user_admin_1',
      problemId: 'prob_1',
      problemTitle: 'Two Sum',
      difficulty: 'Easy',
      code: 'function twoSum(nums, target) { return [0, 1]; }',
      language: 'JavaScript',
      status: 'Accepted',
      runtime: '62ms',
      memory: '42.1MB',
      createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
    }
  ],
  messages: [
    {
      _id: 'msg_1',
      userId: 'user_admin_1',
      username: 'AlexDev',
      problemId: 'prob_1',
      text: 'Great problem for HashMap practice! Remember to handle duplicates.',
      likes: 3,
      createdAt: new Date(Date.now() - 7200000).toISOString()
    }
  ]
};

function loadFallbackFile() {
  if (fs.existsSync(fallbackFilePath)) {
    try {
      const data = JSON.parse(fs.readFileSync(fallbackFilePath, 'utf8'));
      fallbackStore = { ...fallbackStore, ...data };
      // Normalize collections so any writer (server or test runner) sees and
      // persists a complete store shape — partial files must never drop data.
      if (!Array.isArray(fallbackStore.users)) fallbackStore.users = [];
      if (!Array.isArray(fallbackStore.submissions)) fallbackStore.submissions = [];
      if (!Array.isArray(fallbackStore.messages)) fallbackStore.messages = [];
      if (!Array.isArray(fallbackStore.codingProfiles)) fallbackStore.codingProfiles = [];
      if (!Array.isArray(fallbackStore.codingSnapshots)) fallbackStore.codingSnapshots = [];
      if (!Array.isArray(fallbackStore.judgeIssues)) fallbackStore.judgeIssues = [];
      if (!fallbackStore.userData || typeof fallbackStore.userData !== 'object') {
        fallbackStore.userData = {};
      }
      if (!fallbackStore.problems || fallbackStore.problems.length === 0) {
        fallbackStore.problems = seedData.map((p, idx) => ({ ...p, _id: 'prob_' + (idx + 1) }));
      } else if (fallbackStore.problems.length < seedData.length) {
        const existingTitles = new Set(fallbackStore.problems.map(p => (p.title || '').toLowerCase()));
        let nextIdx = fallbackStore.problems.length + 1;
        for (const p of seedData) {
          if (!existingTitles.has((p.title || '').toLowerCase())) {
            fallbackStore.problems.push({ ...p, _id: 'prob_' + nextIdx++ });
          }
        }
      }
    } catch (e) {
      console.error('Error reading fallback store:', e.message);
    }
  }
}

// Always hydrate from disk at module load in non-production environments —
// including when the app is required by the test runner (where initDB()/
// initFallbackData() are intentionally skipped). Production never hydrates or
// writes the local JSON fallback file.
if (!isProduction()) {
  loadFallbackFile();
}

function saveFallbackFile() {
  if (isProduction()) {
    throw new Error('Local JSON fallback writes are disabled in production.');
  }
  try {
    fs.writeFileSync(fallbackFilePath, JSON.stringify(fallbackStore, null, 2));
  } catch (e) {
    console.error('Error writing fallback store:', e.message);
  }
}

function initFallbackData() {
  if (isProduction()) return;
  loadFallbackFile();
  if (!fallbackStore.problems || fallbackStore.problems.length === 0) {
    fallbackStore.problems = seedData.map((p, idx) => ({ ...p, _id: 'prob_' + (idx + 1) }));
  }
  saveFallbackFile();
}

module.exports = {
  initDB,
  isDBConnected: () => isConnected,
  isProdFallbackBlocked,
  getFallbackStore: () => fallbackStore,
  saveFallbackStore: saveFallbackFile,
  seedData
};
