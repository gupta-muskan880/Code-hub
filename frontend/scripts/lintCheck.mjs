/**
 * Zero-dependency frontend security-hygiene check.
 * Fails on conflict markers, dangerouslySetInnerHTML, eval/new Function, or token persistence in localStorage.
 */
import fs from 'node:fs'
import path from 'node:path'

const srcDir = path.resolve(import.meta.dirname, '..', 'src')

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else if (/\.(js|jsx|ts|tsx)$/.test(entry.name) && !/\.test\./.test(entry.name)) out.push(full)
  }
  return out
}

const files = walk(srcDir)
const errors = []

for (const file of files) {
  const rel = path.relative(srcDir, file)
  const content = fs.readFileSync(file, 'utf8')
  if (/^(<{7}|>{7})/m.test(content)) errors.push(`Merge conflict marker in ${rel}`)
  const codeOnly = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
  if (/dangerouslySetInnerHTML/.test(codeOnly)) errors.push(`dangerouslySetInnerHTML found in ${rel}`)
  if (/\bnew\s+Function\s*\(/.test(codeOnly)) errors.push(`Unsafe new Function() in ${rel}`)
  if (/\beval\s*\(/.test(codeOnly)) errors.push(`Unsafe eval() in ${rel}`)
  if (/localStorage\.setItem\s*\(\s*['"]token['"]/.test(codeOnly)) {
    errors.push(`Access token stored in localStorage in ${rel}`)
  }
}

if (errors.length > 0) {
  console.error('Frontend lint failed:')
  for (const e of errors) console.error(' -', e)
  process.exit(1)
}

console.log(`Frontend lint OK (${files.length} files checked)`)
