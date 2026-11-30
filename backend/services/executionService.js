const PISTON_URL = process.env.PISTON_URL || 'https://emkc.org';

const LANGUAGE_MAP = {
  'JavaScript': { pistonLang: 'javascript', pistonVersion: '18.15.0', judge0Id: 63 },
  'Python':     { pistonLang: 'python',     pistonVersion: '3.10.0',  judge0Id: 71 },
  'C++':        { pistonLang: 'c++',         pistonVersion: '10.2.0',  judge0Id: 54 },
  'Java':       { pistonLang: 'java',        pistonVersion: '15.0.2',  judge0Id: 62 },
};

async function executeViaPiston(code, language, stdin = '', timeoutMs = 10000) {
  const langConfig = LANGUAGE_MAP[language] || LANGUAGE_MAP['JavaScript'];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${PISTON_URL}/api/v2/piston/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: langConfig.pistonLang,
        version: langConfig.pistonVersion,
        files: [{ name: 'solution', content: code }],
        stdin,
        run_timeout: 5000,
        compile_timeout: 10000,
        run_memory_limit: 128000000, // 128MB
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) throw new Error(`Piston API error: ${response.status}`);
    const data = await response.json();
    return normalizePistonResult(data);
  } catch (err) {
    clearTimeout(timer);
    if (err.name === 'AbortError') {
      return { status: 'Time Limit Exceeded', statusId: 5, stdout: '', stderr: 'Execution timed out (10s limit)' };
    }
    throw err;
  }
}

function normalizePistonResult(data) {
  const compile = data.compile || {};
  const run = data.run || {};

  if (compile.code !== undefined && compile.code !== 0) {
    return {
      status: 'Compilation Error',
      statusId: 6,
      stdout: '',
      stderr: compile.stderr || compile.output || 'Compilation failed',
      time: '0s',
      memory: '0 KB',
    };
  }
  if (run.code === null && run.signal === 'SIGKILL') {
    return {
      status: 'Time Limit Exceeded',
      statusId: 5,
      stdout: '',
      stderr: 'Time limit exceeded',
      time: '>5s',
      memory: 'N/A',
    };
  }
  const isAccepted = run.code === 0;
  return {
    status: isAccepted ? 'Accepted' : 'Runtime Error',
    statusId: isAccepted ? 3 : 11,
    stdout: run.stdout || '',
    stderr: run.stderr || '',
    time: 'N/A', // Piston free tier doesn't return time
    memory: 'N/A',
  };
}

async function executeViaJudge0(code, languageId, stdin = '') {
  const JUDGE0_KEY = process.env.JUDGE0_API_KEY;
  const JUDGE0_URL = process.env.JUDGE0_URL || 'https://judge0-ce.p.rapidapi.com';
  if (!JUDGE0_KEY || JUDGE0_KEY === 'your_rapidapi_key') {
    throw new Error('Judge0 not configured');
  }

  const response = await fetch(`${JUDGE0_URL}/submissions?base64_encoded=false&wait=true`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-RapidAPI-Key': JUDGE0_KEY,
      'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com',
    },
    body: JSON.stringify({ source_code: code, language_id: languageId, stdin }),
  });
  if (!response.ok) throw new Error(`Judge0 error: ${response.status}`);
  const result = await response.json();
  const statusMap = {
    1: 'In Queue',
    2: 'Processing',
    3: 'Accepted',
    4: 'Wrong Answer',
    5: 'Time Limit Exceeded',
    6: 'Compilation Error',
    7: 'Runtime Error',
    8: 'Runtime Error',
    9: 'Runtime Error',
    10: 'Runtime Error',
    11: 'Runtime Error',
    12: 'Runtime Error',
    13: 'Internal Error',
    14: 'Exec Format Error',
  };
  return {
    status: statusMap[result.status?.id] || 'Accepted',
    statusId: result.status?.id || 3,
    stdout: result.stdout || '',
    stderr: result.stderr || result.compile_output || '',
    time: result.time ? result.time + 's' : 'N/A',
    memory: result.memory ? result.memory + ' KB' : 'N/A',
  };
}

async function runCode(code, language, stdin = '') {
  const langConfig = LANGUAGE_MAP[language] || LANGUAGE_MAP['JavaScript'];
  // Try Judge0 first if configured, else Piston
  if (process.env.JUDGE0_API_KEY && process.env.JUDGE0_API_KEY !== 'your_rapidapi_key') {
    try {
      return await executeViaJudge0(code, langConfig.judge0Id, stdin);
    } catch (e) {
      console.warn('Judge0 failed, falling back to Piston:', e.message);
    }
  }
  return await executeViaPiston(code, language, stdin);
}

module.exports = { runCode, LANGUAGE_MAP };
