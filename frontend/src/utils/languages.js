/**
 * Centralized Frontend Language & Verdict Registry
 * Kept strictly aligned with backend/utils/languages.js and backend/utils/judging.js.
 */

export const LANGUAGES = Object.freeze([
  Object.freeze({
    id: 'javascript',
    label: 'JavaScript',
    monacoLang: 'javascript',
    fileName: 'solution.js',
    pistonLang: 'javascript',
    judge0Id: 63,
  }),
  Object.freeze({
    id: 'python',
    label: 'Python',
    monacoLang: 'python',
    fileName: 'solution.py',
    pistonLang: 'python',
    judge0Id: 71,
  }),
  Object.freeze({
    id: 'cpp',
    label: 'C++',
    monacoLang: 'cpp',
    fileName: 'solution.cpp',
    pistonLang: 'c++',
    judge0Id: 54,
  }),
  Object.freeze({
    id: 'java',
    label: 'Java',
    monacoLang: 'java',
    fileName: 'Main.java',
    pistonLang: 'java',
    judge0Id: 62,
  }),
  Object.freeze({
    id: 'c',
    label: 'C',
    monacoLang: 'c',
    fileName: 'solution.c',
    pistonLang: 'c',
    judge0Id: 50,
  }),
])

export const DEFAULT_CODE = Object.freeze({
  javascript: `// Write your solution reading from stdin and printing to stdout
const fs = require('fs');
const input = fs.readFileSync(0, 'utf8').trim();
`,
  python: `# Write your solution reading from stdin and printing to stdout
import sys

def solve():
    data = sys.stdin.read().strip()
    # your code

if __name__ == '__main__':
    solve()
`,
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    // your code
    return 0;
}
`,
  java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        // your code
    }
}
`,
  c: `#include <stdio.h>

int main(void) {
    // your code
    return 0;
}
`,
})

export const VERDICT_STYLES = Object.freeze({
  Pending: 'text-slate-300 bg-slate-400/10 border-slate-400/30',
  Running: 'text-cyan-300 bg-cyan-400/10 border-cyan-400/30',
  Accepted: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/30',
  'Wrong Answer': 'text-rose-400 bg-rose-400/10 border-rose-400/30',
  'Compilation Error': 'text-red-400 bg-red-400/10 border-red-400/30',
  'Runtime Error': 'text-orange-400 bg-orange-400/10 border-orange-400/30',
  'Time Limit Exceeded': 'text-amber-400 bg-amber-400/10 border-amber-400/30',
  'Memory Limit Exceeded': 'text-amber-400 bg-amber-400/10 border-amber-400/30',
  'Internal Judge Error': 'text-purple-300 bg-purple-400/10 border-purple-400/30',
  'Judging Unavailable': 'text-amber-300 bg-amber-500/10 border-amber-500/30',
  // Legacy aliases for historical submission records
  'Time Limit': 'text-amber-400 bg-amber-400/10 border-amber-400/30',
  'Memory Limit': 'text-amber-400 bg-amber-400/10 border-amber-400/30',
  'Infrastructure Error': 'text-purple-300 bg-purple-400/10 border-purple-400/30',
  'Submission Error': 'text-slate-400 bg-slate-400/10 border-slate-400/30',
})

export const UNAVAILABLE_METRIC = 'Unavailable'

export function getLanguageById(id) {
  return LANGUAGES.find((l) => l.id === id) || null
}

export function getLanguageLabel(id) {
  return getLanguageById(id)?.label || 'Unknown'
}

export function getMonacoLang(id) {
  return getLanguageById(id)?.monacoLang || 'plaintext'
}

export function formatMetric(value) {
  if (value === null || value === undefined || value === '') return UNAVAILABLE_METRIC
  return String(value)
}

export function isInfrastructureVerdict(status) {
  return (
    status === 'Internal Judge Error' ||
    status === 'Judging Unavailable' ||
    status === 'Infrastructure Error'
  )
}
