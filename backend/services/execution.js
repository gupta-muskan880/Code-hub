/**
 * Code Execution Service — Wandbox adapter
 *
 * Primary provider: Wandbox (https://wandbox.org)
 * - Free, no API key required, supports Python, C++, Java, JavaScript
 * - As of 2026, the public Piston API is whitelist-only; Wandbox is the working alternative.
 *
 * Adapter interface: execute({ code, language, stdin })
 * Returns: { stdout, stderr, compileOutput, exitCode, time, memory, status }
 *
 * To add Judge0: implement judgeZeroExecute() and swap the provider in execute().
 */

const https = require("https");

// Map our canonical language names to Wandbox compiler names
const WANDBOX_COMPILERS = {
  python:     "cpython-3.13.18",
  python3:    "cpython-3.13.18",
  javascript: "nodejs-20.17.0",
  js:         "nodejs-20.17.0",
  cpp:        "gcc-13.2.0",
  "c++":      "gcc-13.2.0",
  java:       "openjdk-jdk-23.0.2",
};

// Map our canonical names to file extensions Wandbox expects for stdin
const WANDBOX_OPTS = {
  cpp:        { options: "warning,optimize" },
  "c++":      { options: "warning,optimize" },
  java:       { options: "" },
  python:     { options: "" },
  python3:    { options: "" },
  javascript: { options: "" },
  js:         { options: "" },
};

function wandboxRequest(payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const options = {
      hostname: "wandbox.org",
      path: "/api/compile.json",
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: { program_output: data, error: "parse error" } });
        }
      });
    });

    req.on("error", (e) => reject(new Error(`Wandbox request failed: ${e.message}`)));
    req.setTimeout(12000, () => {
      req.destroy();
      reject(new Error("Execution timeout: provider did not respond within 12s"));
    });

    req.write(body);
    req.end();
  });
}

/**
 * Run code via Wandbox.
 * @param {object} opts
 * @param {string} opts.code
 * @param {string} opts.language  - canonical: python|javascript|cpp|java
 * @param {string} [opts.stdin]
 * @returns {Promise<ExecutionResult>}
 */
async function execute({ code, language, stdin = "" }) {
  const lang = (language || "").toLowerCase();
  const compiler = WANDBOX_COMPILERS[lang];
  if (!compiler) {
    return {
      stdout: "",
      stderr: "",
      compileOutput: "",
      exitCode: 1,
      status: "Unsupported Language",
      time: null,
      memory: null,
    };
  }

  const opts = WANDBOX_OPTS[lang] || {};
  const payload = {
    compiler,
    code,
    stdin: stdin || "",
    "compiler-option-raw": "",
    "runtime-option-raw": "",
    ...opts,
  };

  const startTime = Date.now();
  let result;
  try {
    result = await wandboxRequest(payload);
  } catch (err) {
    return {
      stdout: "",
      stderr: err.message,
      compileOutput: "",
      exitCode: 1,
      status: "Provider Error",
      time: null,
      memory: null,
    };
  }
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(3);

  if (result.status !== 200) {
    return {
      stdout: "",
      stderr: "Execution provider returned HTTP " + result.status,
      compileOutput: "",
      exitCode: 1,
      status: "Provider Error",
      time: null,
      memory: null,
    };
  }

  const r = result.body;
  const exitCode = parseInt(r.status ?? "0", 10);
  const compileError = (r.compiler_error || "").trim();
  const programError = (r.program_error || "").trim();
  const programOutput = (r.program_output || "").trim();

  let status;
  if (compileError) {
    status = "Compilation Error";
  } else if (exitCode !== 0) {
    if (exitCode === 124) status = "Time Limit Exceeded";
    else status = "Runtime Error";
  } else {
    status = "Success";
  }

  return {
    stdout: programOutput,
    stderr: programError,
    compileOutput: compileError,
    exitCode,
    status,
    time: elapsed,
    memory: null, // Wandbox does not expose memory usage
  };
}

/**
 * Run code and judge against expected output (exact match after trim).
 * Returns per-testcase results plus an aggregate verdict.
 */
async function judgeTestCases({ code, language, testCases }) {
  const results = [];
  let allPassed = true;
  let verdict = "Accepted";

  for (const tc of testCases) {
    const execResult = await execute({ code, language, stdin: tc.input || "" });

    // Normalize output for comparison
    const actual = (execResult.stdout || "").trim().replace(/\r\n/g, "\n");
    const expected = (tc.expectedOutput || "").trim().replace(/\r\n/g, "\n");

    let tcStatus;
    if (execResult.status === "Compilation Error") {
      tcStatus = "Compilation Error";
      allPassed = false;
      verdict = "Compilation Error";
    } else if (execResult.status === "Runtime Error") {
      tcStatus = "Runtime Error";
      allPassed = false;
      if (verdict === "Accepted") verdict = "Runtime Error";
    } else if (execResult.status === "Time Limit Exceeded") {
      tcStatus = "Time Limit Exceeded";
      allPassed = false;
      if (verdict === "Accepted") verdict = "Time Limit Exceeded";
    } else if (actual === expected) {
      tcStatus = "Accepted";
    } else {
      tcStatus = "Wrong Answer";
      allPassed = false;
      if (verdict === "Accepted") verdict = "Wrong Answer";
    }

    results.push({
      status: tcStatus,
      stdout: execResult.stdout,
      stderr: execResult.stderr || execResult.compileOutput,
      time: execResult.time,
      // Only expose expected output for visible (sample) test cases
      expectedOutput: tc.hidden ? undefined : tc.expectedOutput,
    });
  }

  return { results, verdict, allPassed };
}

module.exports = { execute, judgeTestCases };
