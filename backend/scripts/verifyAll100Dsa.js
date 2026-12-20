/**
 * Authoring-time verifier for the full 100-problem original DSA bank:
 *   pilotProblems (25) + DSA_PACK_PART1 (37) + DSA_PACK_PART2 (38) = 100 problems.
 * Executes independent JS + Python reference solutions and confirms wrong solutions fail.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');
const { PILOT_PROBLEMS } = require('../data/pilotProblems');
const { DSA_PACK_PART1 } = require('../data/dsaPackPart1');
const { DSA_PACK_PART2 } = require('../data/dsaPackPart2');

const ALL_100 = [...PILOT_PROBLEMS, ...DSA_PACK_PART1, ...DSA_PACK_PART2];
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nq-dsa-100-'));

function run(cmd, args, stdin) {
  const r = cp.spawnSync(cmd, args, { input: stdin, encoding: 'utf8', timeout: 8000 });
  return { code: r.status, out: (r.stdout || '').replace(/\r\n/g, '\n').trim(), err: (r.stderr || '').trim() };
}

let passed = 0;
let failed = 0;
const failures = [];

for (const prob of ALL_100) {
  const pDir = path.join(tmpDir, prob.canonicalProblemId);
  fs.mkdirSync(pDir, { recursive: true });
  const jsFile = path.join(pDir, 'sol.js');
  const pyFile = path.join(pDir, 'sol.py');
  const wrongFile = path.join(pDir, 'wrong.js');
  fs.writeFileSync(jsFile, prob.solutions.javascript);
  fs.writeFileSync(pyFile, prob.solutions.python);
  fs.writeFileSync(wrongFile, prob._wrongJs || 'console.log("__WRONG__");');

  let ok = true;
  let wrongRejected = false;
  for (let i = 0; i < prob.testCases.length; i++) {
    const tc = prob.testCases[i];
    const exp = tc.expectedOutput.replace(/\r\n/g, '\n').trim();
    const j = run('node', [jsFile], tc.input);
    if (j.code !== 0 || j.out !== exp) {
      ok = false;
      failures.push(`[${prob.canonicalProblemId}] JS #${i}: exp=${JSON.stringify(exp)} got=${JSON.stringify(j.out)} err=${j.err}`);
    }
    const p = run('python', [pyFile], tc.input);
    if (p.code !== 0 || p.out !== exp) {
      ok = false;
      failures.push(`[${prob.canonicalProblemId}] PY #${i}: exp=${JSON.stringify(exp)} got=${JSON.stringify(p.out)} err=${p.err}`);
    }
    const w = run('node', [wrongFile], tc.input);
    if (w.code !== 0 || w.out !== exp) wrongRejected = true;
  }
  if (!wrongRejected) {
    ok = false;
    failures.push(`[${prob.canonicalProblemId}] wrong solution was NOT rejected`);
  }
  if (ok) passed++;
  else failed++;
}

fs.rmSync(tmpDir, { recursive: true, force: true });
console.log(JSON.stringify({ total: ALL_100.length, passed, failed, failures }, null, 2));
process.exit(failed > 0 ? 1 : 0);
