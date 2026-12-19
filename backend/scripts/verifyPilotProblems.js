/**
 * verifyPilotProblems.js — Executes reference solutions locally at authoring time
 * (NEVER used for untrusted user code in production) to prove every expectedOutput
 * in pilotProblems.js matches independent JS, Python, and Java implementations,
 * and that intentionally wrong solutions are rejected.
 *
 * Run: node backend/scripts/verifyPilotProblems.js
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');
const { PILOT_PROBLEMS } = require('../data/pilotProblems');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nq-pilot-verify-'));
const skipJava = process.argv.includes('--no-java');
const requireCpp = process.argv.includes('--with-cpp');
let cppChecked = 0;

function hasWorkingGpp() {
  const r = cp.spawnSync('g++', ['--version'], { encoding: 'utf8' });
  return r.status === 0;
}
const canRunCpp = requireCpp || hasWorkingGpp();

function runProc(cmd, args, stdin, cwd = tmpDir, timeout = 8000) {
  const res = cp.spawnSync(cmd, args, {
    input: stdin,
    encoding: 'utf8',
    cwd,
    timeout,
  });
  return {
    code: res.status,
    stdout: (res.stdout || '').replace(/\r\n/g, '\n').trim(),
    stderr: (res.stderr || '').trim(),
    error: res.error?.message || null,
  };
}

let passed = 0;
let failed = 0;
const failures = [];
let javaChecked = 0;

for (const prob of PILOT_PROBLEMS) {
  const pDir = path.join(tmpDir, prob.canonicalProblemId);
  fs.mkdirSync(pDir, { recursive: true });
  const jsFile = path.join(pDir, 'solution.js');
  const pyFile = path.join(pDir, 'solution.py');
  const javaFile = path.join(pDir, 'Main.java');
  const cppFile = path.join(pDir, 'solution.cpp');
  const cppBin = path.join(pDir, process.platform === 'win32' ? 'solution.exe' : 'solution');
  const wrongFile = path.join(pDir, 'wrong.js');

  fs.writeFileSync(jsFile, prob.solutions.javascript);
  fs.writeFileSync(pyFile, prob.solutions.python);
  fs.writeFileSync(javaFile, prob.solutions.java);
  fs.writeFileSync(cppFile, prob.solutions.cpp);
  fs.writeFileSync(wrongFile, prob._wrongJs || 'console.log("__WRONG__");');

  let javaCompiled = false;
  if (!skipJava) {
    const comp = runProc('javac', [javaFile], '', pDir, 15000);
    if (comp.code === 0) {
      javaCompiled = true;
      javaChecked++;
    } else {
      failures.push(`[${prob.canonicalProblemId}] Java compile failed: ${comp.stderr || comp.error}`);
    }
  }

  let cppCompiled = false;
  if (canRunCpp) {
    const comp = runProc('g++', ['-std=c++17', '-O2', cppFile, '-o', cppBin], '', pDir, 20000);
    if (comp.code === 0) {
      cppCompiled = true;
      cppChecked++;
    } else {
      failures.push(`[${prob.canonicalProblemId}] C++17 compile failed: ${comp.stderr || comp.error}`);
    }
  }

  let probOk = (javaCompiled || skipJava) && (cppCompiled || !requireCpp);
  let wrongFailedAtLeastOnce = false;

  for (let i = 0; i < prob.testCases.length; i++) {
    const tc = prob.testCases[i];
    const expected = tc.expectedOutput.replace(/\r\n/g, '\n').trim();

    const jsRes = runProc('node', [jsFile], tc.input, pDir);
    if (jsRes.code !== 0 || jsRes.stdout !== expected) {
      probOk = false;
      failures.push(`[${prob.canonicalProblemId}] JS case ${i} failed: expected=${JSON.stringify(expected)} got=${JSON.stringify(jsRes.stdout)} err=${jsRes.stderr}`);
    }

    const pyRes = runProc('python', [pyFile], tc.input, pDir);
    if (pyRes.code !== 0 || pyRes.stdout !== expected) {
      probOk = false;
      failures.push(`[${prob.canonicalProblemId}] PY case ${i} failed: expected=${JSON.stringify(expected)} got=${JSON.stringify(pyRes.stdout)} err=${pyRes.stderr}`);
    }

    if (javaCompiled) {
      const jRes = runProc('java', ['-cp', pDir, 'Main'], tc.input, pDir);
      if (jRes.code !== 0 || jRes.stdout !== expected) {
        probOk = false;
        failures.push(`[${prob.canonicalProblemId}] JAVA case ${i} failed: expected=${JSON.stringify(expected)} got=${JSON.stringify(jRes.stdout)} err=${jRes.stderr}`);
      }
    }

    if (cppCompiled) {
      const cRes = runProc(cppBin, [], tc.input, pDir);
      if (cRes.code !== 0 || cRes.stdout !== expected) {
        probOk = false;
        failures.push(`[${prob.canonicalProblemId}] CPP case ${i} failed: expected=${JSON.stringify(expected)} got=${JSON.stringify(cRes.stdout)} err=${cRes.stderr}`);
      }
    }

    const wRes = runProc('node', [wrongFile], tc.input, pDir);
    if (wRes.code !== 0 || wRes.stdout !== expected) {
      wrongFailedAtLeastOnce = true;
    }
  }

  if (!wrongFailedAtLeastOnce) {
    probOk = false;
    failures.push(`[${prob.canonicalProblemId}] intentionally wrong JS solution unexpectedly passed all cases!`);
  }

  if (probOk) {
    passed++;
    console.log(`PASS ${prob.canonicalProblemId}: ${prob.title} (${prob.testCases.length} tests)`);
  } else {
    failed++;
    console.log(`FAIL ${prob.canonicalProblemId}: ${prob.title}`);
  }
}

try {
  fs.rmSync(tmpDir, { recursive: true, force: true });
} catch (_) {}

console.log(`\nSummary: ${passed}/${PILOT_PROBLEMS.length} passed, ${failed} failed (Java: ${javaChecked}/${PILOT_PROBLEMS.length}, C++17: ${cppChecked}/${PILOT_PROBLEMS.length})`);
if (failures.length) {
  console.error('\nFailures:\n' + failures.join('\n'));
  process.exit(1);
}
