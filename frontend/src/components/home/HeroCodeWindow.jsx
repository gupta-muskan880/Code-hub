import { useState, useEffect } from 'react'
import Editor from '@monaco-editor/react'

const LANGS = {
  js: {
    label: 'JavaScript',
    ext: 'js',
    monaco: 'javascript',
    runtime: '72ms',
    memory: '42.1MB',
    code: `function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const comp = target - nums[i];
    if (map.has(comp)) {
      return [map.get(comp), i];
    }
    map.set(nums[i], i);
  }
}`,
  },
  cpp: {
    label: 'C++',
    ext: 'cpp',
    monaco: 'cpp',
    runtime: '8ms',
    memory: '10.2MB',
    code: `#include <unordered_map>
#include <vector>
using namespace std;

vector<int> twoSum(vector<int>& nums, int target) {
  unordered_map<int, int> map;
  for (int i = 0; i < nums.size(); i++) {
    int comp = target - nums[i];
    if (map.count(comp)) {
      return {map[comp], i};
    }
    map[nums[i]] = i;
  }
  return {};
}`,
  },
  py: {
    label: 'Python',
    ext: 'py',
    monaco: 'python',
    runtime: '58ms',
    memory: '16.4MB',
    code: `def twoSum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        comp = target - num
        if comp in seen:
            return [seen[comp], i]
        seen[num] = i
    return []`,
  },
  java: {
    label: 'Java',
    ext: 'java',
    monaco: 'java',
    runtime: '4ms',
    memory: '44.9MB',
    code: `import java.util.HashMap;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        HashMap<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int comp = target - nums[i];
            if (map.containsKey(comp)) {
                return new int[]{map.get(comp), i};
            }
            map.put(nums[i], i);
        }
        return new int[]{};
    }
}`,
  },
}

const TAB_ORDER = ['cpp', 'py', 'java', 'js']

const TEST_CASES = [
  { label: 'nums = [2,7,11,15], target = 9', expected: '[0,1]' },
  { label: 'nums = [3,2,4], target = 6', expected: '[1,2]' },
  { label: 'nums = [3,3], target = 6', expected: '[0,1]' },
]

export default function HeroCodeWindow() {
  const [lang, setLang] = useState('js')
  const [running, setRunning] = useState(false)
  const [passed, setPassed] = useState([]) // indices of passed test cases
  const [accepted, setAccepted] = useState(false)
  const [hintOpen, setHintOpen] = useState(false)

  // Reset run state when language changes
  useEffect(() => {
    setRunning(false)
    setPassed([])
    setAccepted(false)
  }, [lang])

  function handleRun() {
    if (running) return
    // If already accepted, reset and re-run
    setPassed([])
    setAccepted(false)
    setRunning(true)

    TEST_CASES.forEach((_, idx) => {
      setTimeout(() => {
        setPassed(prev => [...prev, idx])
        if (idx === TEST_CASES.length - 1) {
          setTimeout(() => {
            setRunning(false)
            setAccepted(true)
          }, 500)
        }
      }, 600 * (idx + 1))
    })
  }

  const current = LANGS[lang]

  return (
    <div className="relative">
      {/* AI Hint tooltip */}
      {hintOpen && (
        <div className="z-20 bg-[#161b22] border border-cyan-400/30 rounded-2xl p-4 max-w-xs shadow-2xl"
          style={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0 }}>
          {/* tail */}
          <div className="absolute -top-2 left-6 w-3 h-3 bg-[#161b22] border-l border-t border-cyan-400/30 rotate-45" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-cyan-400 text-xs font-semibold">🤖 AI Assistant</span>
            <button
              onClick={() => setHintOpen(false)}
              className="text-gray-500 hover:text-white transition text-xs leading-none ml-4"
              aria-label="Dismiss hint">
              ✕
            </button>
          </div>
          <p className="text-gray-300 text-xs leading-relaxed">
            Try using a Hash Map to store the numbers you have already seen. For each num, check if (target&nbsp;-&nbsp;num) exists in the map — this gives an O(n) one-pass solution.
          </p>
        </div>
      )}

      {/* Window chrome */}
      <div className="bg-[#161b22] border border-gray-700/80 rounded-2xl overflow-hidden shadow-2xl shadow-black/60">

        {/* Header */}
        <div className="flex items-center gap-2 px-4 py-3 bg-[#0d1117] border-b border-gray-800">
          <div className="w-3 h-3 rounded-full bg-red-500/80" />
          <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
          <div className="w-3 h-3 rounded-full bg-green-500/80" />
          <span className="ml-3 text-xs text-gray-500 font-mono">
            solution.{current.ext} — Two Sum
          </span>
          {/* Language tabs */}
          <div className="ml-auto flex items-center gap-1">
            {TAB_ORDER.map(key => (
              <button
                key={key}
                onClick={() => setLang(key)}
                className={`text-xs px-2 py-0.5 rounded transition font-mono ${
                  lang === key
                    ? 'bg-cyan-400 text-black font-semibold'
                    : 'text-gray-400 hover:text-white'
                }`}>
                {LANGS[key].label}
              </button>
            ))}
          </div>
        </div>

        {/* Monaco Editor */}
        <Editor
          height="320px"
          language={current.monaco}
          value={current.code}
          theme="vs-dark"
          loading={
            <div className="bg-[#0d1117] h-[320px] flex items-center justify-center">
              <span className="text-gray-500 text-sm animate-pulse">Loading editor...</span>
            </div>
          }
          options={{
            readOnly: true,
            minimap: { enabled: false },
            fontSize: 13,
            scrollBeyondLastLine: false,
            lineNumbers: 'on',
            fontFamily: 'monospace',
            renderLineHighlight: 'none',
            overviewRulerBorder: false,
          }}
        />

        {/* Run results panel */}
        {(running || accepted || passed.length > 0) && (
          <div className="border-t border-gray-800 bg-[#0d1117] px-5 py-3 space-y-1.5">
            {TEST_CASES.map((tc, idx) => {
              const isDone = passed.includes(idx)
              const isPending = !isDone && running && passed.length === idx
              return (
                <div key={idx} className="flex items-center gap-3 text-xs font-mono">
                  {isDone ? (
                    <span className="text-green-400 font-semibold">✅ Passed</span>
                  ) : isPending ? (
                    <span className="text-yellow-400 animate-spin inline-block">⟳</span>
                  ) : (
                    <span className="text-gray-600">○</span>
                  )}
                  <span className={isDone ? 'text-gray-300' : 'text-gray-500'}>{tc.label}</span>
                  {isDone && (
                    <span className="text-green-400 ml-auto">→ {tc.expected}</span>
                  )}
                </div>
              )
            })}
            {accepted && (
              <div className="mt-2 flex items-center gap-3 bg-green-500/10 border border-green-400/30 rounded-lg px-3 py-2">
                <span className="text-green-400 font-bold text-xs">✅ Accepted!</span>
                <span className="text-xs text-gray-400">
                  Runtime: <span className="text-green-400">{current.runtime}</span>
                </span>
                <span className="text-xs text-gray-400">
                  Memory: <span className="text-green-400">{current.memory}</span>
                </span>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 bg-[#0d1117] border-t border-gray-800">
          <div className="flex gap-3 items-center">
            {/* AI Hint badge */}
            <button
              onClick={() => setHintOpen(v => !v)}
              className="text-xs bg-cyan-400/10 border border-cyan-400/30 text-cyan-400 px-2.5 py-1 rounded-full hover:bg-cyan-400/20 transition">
              🤖 AI Hint Available
            </button>
          </div>
          <div className="flex items-center gap-4">
            {!running && !accepted && (
              <>
                <span className="text-xs text-gray-500">⏱ <span className="text-green-400">{current.runtime}</span></span>
                <span className="text-xs text-gray-500">💾 <span className="text-green-400">{current.memory}</span></span>
              </>
            )}
            <button
              onClick={handleRun}
              disabled={running}
              className={`text-xs font-semibold px-4 py-1.5 rounded-lg border transition ${
                running
                  ? 'bg-green-500/5 text-green-600 border-green-400/20 cursor-not-allowed'
                  : 'bg-green-500/10 text-green-400 border border-green-400/30 hover:bg-green-400 hover:text-black'
              }`}>
              {running ? '⟳ Running...' : '▶ Run Code'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
