/**
 * Zero-dependency backend syntax and security-hygiene check.
 * Fails on syntax errors, merge conflict markers, or unsafe runtime primitives.
 */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set(['node_modules', '.git', 'tests', 'scripts', 'data']);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

const files = walk(root);
const errors = [];

for (const file of files) {
  const rel = path.relative(root, file);
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    errors.push(`Syntax error in ${rel}: ${err.stderr?.toString() || err.message}`);
  }
  const src = fs.readFileSync(file, 'utf8');
  if (/^(<{7}|>{7})/m.test(src)) errors.push(`Merge conflict marker in ${rel}`);
  const codeOnly = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  if (/\bnew\s+Function\s*\(/.test(codeOnly)) errors.push(`Unsafe new Function() in ${rel}`);
  if (/\beval\s*\(/.test(codeOnly)) errors.push(`Unsafe eval() in ${rel}`);
}

if (errors.length > 0) {
  console.error('Backend lint failed:');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log(`Backend lint OK (${files.length} files checked)`);
