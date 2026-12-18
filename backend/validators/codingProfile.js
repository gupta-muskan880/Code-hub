const { z } = require('zod');

const PLATFORM_IDS = ['leetcode', 'gfg', 'hackerrank', 'codechef', 'codeforces', 'github'];
const HANDLE_RE = /^[A-Za-z0-9_-]{1,39}$/;

const nullableCount = z.number().int().min(0).nullable().optional();
const nullableRating = z.number().nullable().optional();
const nullableRank = z.string().max(40).nullable().optional();

const manualStatsSchema = z.object({
  solvedTotal: nullableCount,
  easy: nullableCount,
  medium: nullableCount,
  hard: nullableCount,
  rating: nullableRating,
  rank: nullableRank,
}).strict();

const connectSchema = z.object({
  platform: z.enum(PLATFORM_IDS),
  handle: z.string().regex(HANDLE_RE, 'Handle may contain 1-39 letters, digits, underscore or hyphen'),
  profileUrl: z.string().url().startsWith('https://').max(300).optional(),
}).strict();

const patchSchema = z.object({
  handle: z.string().regex(HANDLE_RE).optional(),
  profileUrl: z.string().url().startsWith('https://').max(300).optional(),
  manualStats: manualStatsSchema.optional(),
}).strict();

const settingsSchema = z.object({
  publicProfileEnabled: z.boolean().optional(),
  publicHandle: z.string().regex(/^[a-z0-9_-]{3,30}$/).nullable().optional(),
}).strict();

function firstIssue(issue) {
  const path = issue.path.join('.');
  return `${path ? path + ': ' : ''}${issue.message}`;
}

module.exports = { connectSchema, patchSchema, settingsSchema, manualStatsSchema, firstIssue };
