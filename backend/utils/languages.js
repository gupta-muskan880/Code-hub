/**
 * Centralized Language Registry — Single source of truth for backend execution,
 * validation, Monaco mapping, Piston, and Judge0 identifiers.
 * Supports: JavaScript, Python, C++, Java, and C.
 */
const LANGUAGE_REGISTRY = Object.freeze({
  javascript: Object.freeze({
    id: 'javascript',
    label: 'JavaScript',
    monacoId: 'javascript',
    fileName: 'solution.js',
    pistonLang: 'javascript',
    pistonVersion: '18.15.0',
    judge0Id: 63,
    aliases: ['javascript', 'js', 'node', 'nodejs', 'ecmascript'],
  }),
  python: Object.freeze({
    id: 'python',
    label: 'Python',
    monacoId: 'python',
    fileName: 'solution.py',
    pistonLang: 'python',
    pistonVersion: '3.10.0',
    judge0Id: 71,
    aliases: ['python', 'py', 'python3'],
  }),
  cpp: Object.freeze({
    id: 'cpp',
    label: 'C++',
    monacoId: 'cpp',
    fileName: 'solution.cpp',
    pistonLang: 'c++',
    pistonVersion: '10.2.0',
    judge0Id: 54,
    aliases: ['cpp', 'c++', 'cc', 'cxx', 'g++'],
  }),
  java: Object.freeze({
    id: 'java',
    label: 'Java',
    monacoId: 'java',
    fileName: 'Main.java',
    pistonLang: 'java',
    pistonVersion: '15.0.2',
    judge0Id: 62,
    aliases: ['java'],
  }),
  c: Object.freeze({
    id: 'c',
    label: 'C',
    monacoId: 'c',
    fileName: 'solution.c',
    pistonLang: 'c',
    pistonVersion: '10.2.0',
    judge0Id: 50,
    aliases: ['c', 'gcc', 'c99', 'c11'],
  }),
});

const ALIAS_TO_ID = new Map();
for (const [id, entry] of Object.entries(LANGUAGE_REGISTRY)) {
  ALIAS_TO_ID.set(id, id);
  ALIAS_TO_ID.set(entry.label.toLowerCase(), id);
  for (const alias of entry.aliases) {
    ALIAS_TO_ID.set(alias.toLowerCase(), id);
  }
}

function normalizeLanguage(input) {
  if (typeof input !== 'string') return null;
  const key = input.trim().toLowerCase();
  if (!key) return null;
  return ALIAS_TO_ID.get(key) || null;
}

function getLanguageConfig(input) {
  const id = normalizeLanguage(input);
  return id ? LANGUAGE_REGISTRY[id] : null;
}

const SUPPORTED_LANGUAGE_IDS = Object.freeze(Object.keys(LANGUAGE_REGISTRY));
const SUPPORTED_LANGUAGE_LABELS = Object.freeze(
  Object.values(LANGUAGE_REGISTRY).map((l) => l.label)
);

module.exports = {
  LANGUAGE_REGISTRY,
  SUPPORTED_LANGUAGE_IDS,
  SUPPORTED_LANGUAGE_LABELS,
  normalizeLanguage,
  getLanguageConfig,
};
