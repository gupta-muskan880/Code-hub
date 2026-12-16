import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Play, CheckCircle2, RotateCcw, Terminal, ArrowUpRight, Copy, Check } from 'lucide-react'

const LANGUAGES = [
  {
    id: 'cpp',
    label: 'C++',
    filename: 'two_sum.cpp',
    code: [
      '#include <unordered_map>',
      '#include <vector>',
      'using namespace std;',
      '',
      'vector<int> twoSum(vector<int>& nums, int target) {',
      '  unordered_map<int, int> seen;',
      '  for (int i = 0; i < (int)nums.size(); ++i) {',
      '    int need = target - nums[i];',
      '    if (seen.count(need)) return {seen[need], i};',
      '    seen[nums[i]] = i;',
      '  }',
      '  return {};',
      '}',
    ],
  },
  {
    id: 'python',
    label: 'Python',
    filename: 'two_sum.py',
    code: [
      'def two_sum(nums: list[int], target: int) -> list[int]:',
      '    seen: dict[int, int] = {}',
      '    for idx, value in enumerate(nums):',
      '        need = target - value',
      '        if need in seen:',
      '            return [seen[need], idx]',
      '        seen[value] = idx',
      '    return []',
    ],
  },
  {
    id: 'java',
    label: 'Java',
    filename: 'Solution.java',
    code: [
      'import java.util.HashMap;',
      '',
      'class Solution {',
      '  public int[] twoSum(int[] nums, int target) {',
      '    HashMap<Integer, Integer> seen = new HashMap<>();',
      '    for (int i = 0; i < nums.length; i++) {',
      '      int need = target - nums[i];',
      '      if (seen.containsKey(need)) {',
      '        return new int[] { seen.get(need), i };',
      '      }',
      '      seen.put(nums[i], i);',
      '    }',
      '    return new int[] {};',
      '  }',
      '}',
    ],
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    filename: 'twoSum.js',
    code: [
      'export function twoSum(nums, target) {',
      '  const seen = new Map();',
      '  for (let i = 0; i < nums.length; i++) {',
      '    const need = target - nums[i];',
      '    if (seen.has(need)) return [seen.get(need), i];',
      '    seen.set(nums[i], i);',
      '  }',
      '  return [];',
      '}',
    ],
  },
]

const SAMPLE_CASES = [
  {
    id: 'case1',
    label: 'Case 1',
    input: 'nums = [2, 7, 11, 15], target = 9',
    expected: '[0, 1]',
    trace: 'i=1 -> need = 9 - 7 = 2 found in seen[2] = 0',
  },
  {
    id: 'case2',
    label: 'Case 2',
    input: 'nums = [3, 2, 4], target = 6',
    expected: '[1, 2]',
    trace: 'i=2 -> need = 6 - 4 = 2 found in seen[2] = 1',
  },
]

function highlightToken(line) {
  const keywords = /\b(def|return|for|in|if|import|from|class|public|int|new|const|let|export|function|using|namespace|std|void|include)\b/g
  const commentIdx = line.indexOf('//') >= 0 ? line.indexOf('//') : line.indexOf('# ')
  if (line.trimStart().startsWith('#include')) {
    return <span className="text-cyan-300">{line}</span>
  }
  if (commentIdx >= 0) {
    return (
      <>
        <span>{line.slice(0, commentIdx)}</span>
        <span className="text-slate-500">{line.slice(commentIdx)}</span>
      </>
    )
  }

  const parts = line.split(keywords)
  return parts.map((part, i) => {
    if (keywords.test(part)) {
      keywords.lastIndex = 0
      return (
        <span key={i} className="text-cyan-300 font-medium">
          {part}
        </span>
      )
    }
    return <span key={i}>{part}</span>
  })
}

export default function HeroCodePreview() {
  const [langId, setLangId] = useState('cpp')
  const [caseId, setCaseId] = useState('case1')
  const [demoRan, setDemoRan] = useState(false)
  const [isRunning, setIsRunning] = useState(false)
  const [copied, setCopied] = useState(false)

  const currentLang = LANGUAGES.find((l) => l.id === langId) || LANGUAGES[0]
  const currentCase = SAMPLE_CASES.find((c) => c.id === caseId) || SAMPLE_CASES[0]

  const handleLangKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      const next = LANGUAGES[(idx + 1) % LANGUAGES.length]
      setLangId(next.id)
      setDemoRan(false)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      const prev = LANGUAGES[(idx - 1 + LANGUAGES.length) % LANGUAGES.length]
      setLangId(prev.id)
      setDemoRan(false)
    }
  }

  const handleRunDemo = () => {
    setIsRunning(true)
    setTimeout(() => {
      setIsRunning(false)
      setDemoRan(true)
    }, 260)
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentLang.code.join('\n'))
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div className="nq-code-surface rounded-2xl border border-[#263342] overflow-hidden shadow-xl">
      {/* Top Window Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#111923] border-b border-[#263342]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
          </div>
          <span className="font-mono text-xs text-slate-300 truncate">{currentLang.filename}</span>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-cyan-500/10 text-[#22D3EE] border border-[#22D3EE]/30">
          <Terminal className="w-3 h-3" aria-hidden="true" />
          <span>Interactive Demo (Simulated)</span>
        </span>
      </div>

      {/* Language Switcher + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#0E151F] border-b border-[#263342]">
        <div role="tablist" aria-label="Code preview language" className="flex items-center gap-1 overflow-x-auto">
          {LANGUAGES.map((lang, idx) => {
            const selected = lang.id === langId
            return (
              <button
                key={lang.id}
                type="button"
                role="tab"
                id={`hero-tab-${lang.id}`}
                aria-selected={selected}
                aria-controls={`hero-panel-${lang.id}`}
                onClick={() => {
                  setLangId(lang.id)
                  setDemoRan(false)
                }}
                onKeyDown={(e) => handleLangKeyDown(e, idx)}
                className={`relative px-2.5 py-1.5 rounded-md text-xs font-mono font-medium transition-colors whitespace-nowrap ${
                  selected
                    ? 'text-[#22D3EE] bg-[#111923]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lang.label}
                {selected && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-1.5 bottom-0 h-[2px] bg-[#22D3EE] rounded-full"
                  />
                )}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy sample code"
            className="p-1.5 rounded-md border border-[#263342] text-slate-400 hover:text-slate-200 hover:border-slate-500 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={handleRunDemo}
            disabled={isRunning}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-[#22D3EE] text-[#0B1017] hover:bg-[#38BDF8] transition-colors disabled:opacity-60"
          >
            <Play className="w-3 h-3 fill-current" aria-hidden="true" />
            <span>{isRunning ? 'Running...' : 'Run Demo'}</span>
          </button>
        </div>
      </div>

      {/* Code Viewport */}
      <div
        role="tabpanel"
        id={`hero-panel-${currentLang.id}`}
        aria-labelledby={`hero-tab-${currentLang.id}`}
        className="px-4 py-3.5 font-mono text-[12px] sm:text-[13px] leading-6 overflow-x-auto min-h-[245px] bg-[#0B1017]"
      >
        <pre className="m-0">
          <code>
            {currentLang.code.map((line, i) => (
              <div key={i} className="flex gap-4">
                <span className="select-none text-slate-600 w-5 text-right shrink-0">{i + 1}</span>
                <span className="text-slate-200 whitespace-pre">{highlightToken(line)}</span>
              </div>
            ))}
          </code>
        </pre>
      </div>

      {/* Simulated Test Case & Output Drawer */}
      <div className="px-4 py-3 bg-[#111923] border-t border-[#263342] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Sample Input:
            </span>
            {SAMPLE_CASES.map((tc) => (
              <button
                key={tc.id}
                type="button"
                onClick={() => {
                  setCaseId(tc.id)
                  setDemoRan(false)
                }}
                className={`px-2 py-0.5 rounded text-[11px] font-mono border transition-colors ${
                  caseId === tc.id
                    ? 'border-[#22D3EE]/60 bg-cyan-500/10 text-[#22D3EE]'
                    : 'border-[#263342] text-slate-400 hover:text-slate-200'
                }`}
              >
                {tc.label}
              </button>
            ))}
          </div>

          {demoRan && (
            <button
              type="button"
              onClick={() => setDemoRan(false)}
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="rounded-lg bg-[#0B1017] border border-[#263342] px-3 py-2 font-mono text-xs space-y-1">
          <div className="text-slate-300">
            <span className="text-slate-500">input: </span>
            {currentCase.input}
          </div>
          {demoRan ? (
            <>
              <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Simulated Demo Output: {currentCase.expected}</span>
              </div>
              <div className="text-[11px] text-slate-400">{currentCase.trace}</div>
            </>
          ) : (
            <div className="text-slate-500 text-[11px]">
              Click &ldquo;Run Demo&rdquo; to preview simulated output, or open the live judge for full test execution.
            </div>
          )}
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
          <span>Demo mode only · Complexity: O(n) time / O(n) space</span>
          <Link
            to="/problems"
            className="inline-flex items-center gap-1 font-semibold text-[#22D3EE] hover:underline"
          >
            <span>Open Live Judge</span>
            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  )
}
