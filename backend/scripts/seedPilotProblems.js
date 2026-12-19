/**
 * Idempotent non-destructive seeder for the 25 verified pilot problems.
 * Inserts or updates by canonicalProblemId without deleting legacy problems.
 *
 * Usage:
 *   node backend/scripts/seedPilotProblems.js           # updates MongoDB if MONGO_URI reachable, else fallback JSON
 */
require('dotenv').config({ path: require('node:path').join(__dirname, '..', '.env') });
const { PILOT_PROBLEMS } = require('../data/pilotProblems');
const Problem = require('../models/Problem');
const { initDB, isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');

async function seedPilot() {
  await initDB();
  let upserted = 0;

  if (isDBConnected()) {
    for (const p of PILOT_PROBLEMS) {
      const { _wrongJs, ...doc } = p;
      doc.validationStatus = 'validated';
      doc.lastVerifiedAt = new Date();
      await Problem.findOneAndUpdate(
        { canonicalProblemId: p.canonicalProblemId },
        { $set: doc },
        { upsert: true, new: true }
      );
      upserted++;
    }
    console.log(`Seeded ${upserted} verified pilot problems into MongoDB.`);
  } else {
    const store = getFallbackStore();
    if (!Array.isArray(store.problems)) store.problems = [];
    for (const p of PILOT_PROBLEMS) {
      const { _wrongJs, ...doc } = p;
      doc.validationStatus = 'validated';
      doc.lastVerifiedAt = new Date().toISOString();
      const idx = store.problems.findIndex((x) => x.canonicalProblemId === p.canonicalProblemId);
      if (idx >= 0) {
        store.problems[idx] = { ...store.problems[idx], ...doc };
      } else {
        store.problems.unshift({ ...doc, _id: `pilot_${p.canonicalProblemId}` });
      }
      upserted++;
    }
    saveFallbackStore();
    console.log(`Seeded ${upserted} verified pilot problems into local fallback store.`);
  }
  process.exit(0);
}

seedPilot().catch((err) => {
  console.error('Seed pilot failed:', err.message);
  process.exit(1);
});
