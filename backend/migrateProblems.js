/**
 * migrateProblems.js — Idempotent Phase 0 schema migration
 *
 * Safe to run multiple times. Only modifies problems that are missing
 * the new fields. Never deletes or resets existing records.
 *
 * Run: node backend/migrateProblems.js
 */

require('dotenv').config({ path: __dirname + '/.env' });
const mongoose = require('mongoose');
const Problem = require('./models/Problem');

// Minimal test cases for the seed problems that currently have none.
// These are plain I/O pairs derived from the problem descriptions.
const TEST_CASE_PATCHES = {
  'Two Sum': {
    examples: [
      { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]', explanation: 'nums[0] + nums[1] = 9' },
      { input: 'nums = [3,2,4], target = 6',     output: '[1,2]', explanation: 'nums[1] + nums[2] = 6' },
    ],
    constraints: ['2 <= nums.length <= 10^4', '-10^9 <= nums[i] <= 10^9', 'Only one valid answer exists.'],
    hints: [
      'Think about what you need to look up for each element.',
      'A hash map lets you check if the complement exists in O(1).',
      'Store each number and its index as you iterate.',
    ],
    testCases: [
      { input: '2 7 11 15\n9', expectedOutput: '0 1', isHidden: false },
      { input: '3 2 4\n6',     expectedOutput: '1 2', isHidden: false },
      { input: '3 3\n6',       expectedOutput: '0 1', isHidden: true  },
    ],
  },
  'Contains Duplicate': {
    examples: [
      { input: 'nums = [1,2,3,1]',     output: 'true',  explanation: '1 appears twice.' },
      { input: 'nums = [1,2,3,4]',     output: 'false', explanation: 'All distinct.' },
    ],
    constraints: ['1 <= nums.length <= 10^5', '-10^9 <= nums[i] <= 10^9'],
    hints: [
      'If you could check in O(1) whether you have already seen a value, the problem becomes trivial.',
    ],
    testCases: [
      { input: '1 2 3 1', expectedOutput: 'true',  isHidden: false },
      { input: '1 2 3 4', expectedOutput: 'false', isHidden: false },
      { input: '1 1 1 3 3 4 3 2 4 2', expectedOutput: 'true', isHidden: true },
    ],
  },
  'Valid Anagram': {
    examples: [
      { input: 's = "anagram", t = "nagaram"', output: 'true'  },
      { input: 's = "rat",     t = "car"',     output: 'false' },
    ],
    constraints: ['1 <= s.length, t.length <= 5 * 10^4', 's and t consist of lowercase English letters.'],
    hints: [
      'If the strings have different lengths, they cannot be anagrams.',
      'Count character frequencies with an array of size 26.',
    ],
    testCases: [
      { input: 'anagram\nnagaram', expectedOutput: 'true',  isHidden: false },
      { input: 'rat\ncar',         expectedOutput: 'false', isHidden: false },
      { input: 'a\na',             expectedOutput: 'true',  isHidden: true  },
    ],
  },
};

async function migrate() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/nexqode';
  console.log('Connecting to:', mongoUri.replace(/:([^:@]+)@/, ':****@'));

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
  console.log('Connected.\n');

  const problems = await Problem.find({});
  console.log(`Found ${problems.length} problems.\n`);

  let updated = 0;
  let skipped = 0;

  for (const p of problems) {
    const patch = TEST_CASE_PATCHES[p.title];
    let changed = false;

    // Always ensure hints array is populated from legacy hint string
    if ((!p.hints || p.hints.length === 0) && p.hint) {
      p.hints = [p.hint];
      changed = true;
    }

    if (patch) {
      if (!p.examples || p.examples.length === 0) {
        p.examples = patch.examples;
        changed = true;
      }
      if (!p.constraints || p.constraints.length === 0) {
        p.constraints = patch.constraints;
        changed = true;
      }
      if ((!p.hints || p.hints.length === 0) && patch.hints) {
        p.hints = patch.hints;
        changed = true;
      }
      if (!p.testCases || p.testCases.length === 0) {
        p.testCases = patch.testCases;
        changed = true;
      }
    }

    if (changed) {
      await p.save();
      console.log(`  ✓ Updated: "${p.title}"`);
      updated++;
    } else {
      skipped++;
    }
  }

  console.log(`\nMigration complete: ${updated} updated, ${skipped} already up-to-date.`);
  await mongoose.disconnect();
}

migrate().catch(err => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
