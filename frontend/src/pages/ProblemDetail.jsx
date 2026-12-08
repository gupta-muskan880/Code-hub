import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import axios from 'axios'
import AIChatbot from '../components/AIChatbot'
import Discussion from '../components/Discussion'
import { useAuth } from '../context/AuthContext'

const API = 'http://localhost:5000'

// Canonical language names sent to the backend execution service
const LANGUAGES = [
  { label: 'C++',        value: 'cpp',        monaco: 'cpp' },
  { label: 'Java',       value: 'java',       monaco: 'java' },
  { label: 'Python',     value: 'python',     monaco: 'python' },
  { label: 'JavaScript', value: 'javascript', monaco: 'javascript' },
]

const STARTER_CODE = {
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    // Write your solution here
    return 0;
}`,
  java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        // Write your solution here
    }
}`,
  python: `import sys
input = sys.stdin.readline

def solve():
    # Write your solution here
    pass

solve()`,
  javascript: `const lines = require('fs').readFileSync('/dev/stdin','utf8').trim().split('\\n');
// Write your solution here
`,
}

const DIFF_STYLE = {
  Easy:   'text-green-400 bg-green-400/10 border-green-400/20',
  Medium: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20',
  Hard:   'text-red-400 bg-red-400/10 border-red-400/20',
}

const VERDICT_COLOR = {
  'Accepted':          'text-green-400 bg-green-400/10 border-green-400/30',
  'Wrong Answer':      'text-red-400 bg-red-400/10 border-red-400/30',
  'Compilation Error': 'text-orange-400 bg-orange-400/10 border-orange-400/30',
  'Runtime Error':     'text-red-400 bg-red-400/10 border-red-400/30',
  'Time Limit Exceeded': 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30',
  'Provider Error':    'text-nx-muted bg-gray-700/30 border-gray-600/30',
  'Success':           'text-green-400 bg-green-400/10 border-green-400/30',
}

export default function ProblemDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, token } = useAuth()
  const editorRef = useRef(null)

  const [problem, setProblem] = useState(null)
  const [lang, setLang] = useState(LANGUAGES[0])
  const [code, setCode] = useState(STARTER_CODE.cpp)
  const [customInput, setCustomInput] = useState('')
  const [showCustomInput, setShowCustomInput] = useState(false)

  // Run mode: stdout/stderr/status (not test-case judging)
  const [runResult, setRunResult]   = useState(null)
  // Submit mode: verdict + per-test results
  const [submitResult, setSubmitResult] = useState(null)
  const [activeResultTab, setActiveResultTab] = useState('output') // output | testcases

  const [loading, setLoading]   = useState(true)
  const [running, setRunning]   = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [activeTab, setActiveTab] = useState('description')
  const [bookmarked, setBookmarked] = useState(false)
  const [note, setNote] = useState('')
  const [noteSaved, setNoteSaved] = useState(false)
  const [newBadges, setNewBadges] = useState([])
  const [solved, setSolved] = useState(false)

  const authHeader = token ? { Authorization: `Bearer ${token}` } : {}

  // Fetch problem
  useEffect(() => {
    setLoading(true)
    fetch(`${API}/problems`)
      .then(r => r.json())
      .then(data => {
        const found = data.find(p => p._id === id)
        setProblem(found)
        if (found && user) {
          axios.get(`${API}/user/bookmarks`, { headers: authHeader })
            .then(r => setBookmarked(r.data.some(b => b._id === id || b === id)))
            .catch(() => {})
          axios.get(`${API}/user/note/${id}`, { headers: authHeader })
            .then(r => setNote(r.data.note || ''))
            .catch(() => {})
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [id, user])

  const toggleBookmark = async () => {
    if (!user) { navigate('/login'); return }
    const res = await axios.post(`${API}/user/bookmark/${id}`, {}, { headers: authHeader })
    setBookmarked(res.data.bookmarks.some(b => b.toString() === id))
    if (res.data.newBadges?.length) setNewBadges(res.data.newBadges)
  }

  const saveNote = async () => {
    if (!user) { navigate('/login'); return }
    await axios.post(`${API}/user/note/${id}`, { note }, { headers: authHeader })
    setNoteSaved(true)
    setTimeout(() => setNoteSaved(false), 2000)
  }

  const switchLang = (l) => {
    setLang(l)
    setCode(STARTER_CODE[l.value])
    setRunResult(null)
    setSubmitResult(null)
  }

  // Run Code — real Wandbox execution via backend
  const handleRun = async () => {
    if (!user) { navigate('/login'); return }
    setRunning(true)
    setRunResult(null)
    setSubmitResult(null)
    try {
      const res = await axios.post(`${API}/api/execute`,
        { code, language: lang.value, stdin: customInput },
        { headers: authHeader }
      )
      setRunResult(res.data)
      setActiveResultTab('output')
    } catch (err) {
      setRunResult({ status: 'Error', stderr: err.response?.data?.error || 'Execution failed. Check if the backend is running.' })
    } finally {
      setRunning(false)
    }
  }

  // Submit Code — run against test cases
  const handleSubmit = async () => {
    if (!user) { navigate('/login'); return }
    setSubmitting(true)
    setRunResult(null)
    setSubmitResult(null)
    try {
      const res = await axios.post(`${API}/api/submit`,
        { code, language: lang.value, problemId: id },
        { headers: authHeader }
      )
      setSubmitResult(res.data)
      setActiveResultTab('testcases')

      if (res.data.verdict === 'Accepted') {
        // Mark problem solved
        try {
          const solveRes = await axios.post(`${API}/user/solve/${id}`, {}, { headers: authHeader })
          setSolved(true)
          if (solveRes.data.newBadges?.length) setNewBadges(solveRes.data.newBadges)
        } catch {}
        // Fire-and-forget: add to spaced repetition revision queue
        axios.post(`${API}/api/revision/add/${id}`, {}, { headers: authHeader }).catch(() => {})
      }
    } catch (err) {
      setSubmitResult({ verdict: 'Error', error: err.response?.data?.error || 'Submission failed.' })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return (
    <div className="pt-14 min-h-screen flex items-center justify-center bg-[#0d1117]">
      <div className="text-nx-muted animate-pulse text-sm">Loading problem...</div>
    </div>
  )
  if (!problem) return (
    <div className="pt-14 min-h-screen flex items-center justify-center bg-[#0d1117]">
      <p className="text-nx-muted">Problem not found. <span onClick={() => navigate('/problems')} className="text-cyan-400 cursor-pointer">Go back</span></p>
    </div>
  )

  const verdict = submitResult?.verdict
  const verdictStyle = VERDICT_COLOR[verdict] || 'text-nx-muted bg-gray-800 border-nx-border'

  return (
    <div className="pt-14 h-screen flex overflow-hidden bg-[#0d1117]">

      {/* ── Left Panel ── */}
      <div className="w-2/5 border-r border-nx-border flex flex-col overflow-hidden min-w-[320px]">
        {/* Tabs */}
        <div className="flex border-b border-nx-border bg-[#161b22] overflow-x-auto">
          {['description', 'approach', 'complexity', 'notes', 'discussion'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-3 py-3 text-xs font-semibold whitespace-nowrap transition ${
                activeTab === tab ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-nx-muted hover:text-nx-text'
              }`}>
              {tab === 'complexity' ? '⏱ Complexity'
               : tab === 'approach' ? '💡 Approach'
               : tab === 'notes' ? '📝 Notes'
               : tab === 'discussion' ? '💬 Discussion'
               : '📄 Description'}
            </button>
          ))}
          <button onClick={toggleBookmark}
            className={`ml-auto px-4 py-3 text-lg transition ${bookmarked ? 'text-yellow-400' : 'text-gray-600 hover:text-yellow-400'}`}>
            🔖
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'description' && (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <h1 className="text-lg font-bold text-nx-text">{problem.title}</h1>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${DIFF_STYLE[problem.difficulty]}`}>
                  {problem.difficulty}
                </span>
              </div>
              <div className="flex gap-2 mb-4 flex-wrap">
                {problem.tags?.map(t => (
                  <span key={t} className="text-xs bg-[#0d1117] text-nx-muted px-2 py-0.5 rounded-full border border-nx-border">{t}</span>
                ))}
              </div>
              <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-line mb-6">{problem.description}</p>

              {/* Sample test cases */}
              {problem.sampleTestCases?.length > 0 && (
                <div className="mt-4">
                  <p className="text-nx-muted text-xs font-semibold uppercase tracking-wider mb-3">Sample Test Cases</p>
                  {problem.sampleTestCases.map((tc, i) => (
                    <div key={i} className="mb-3 bg-[#0d1117] border border-nx-border rounded-xl p-4">
                      <p className="text-xs text-nx-muted font-semibold mb-1">Example {i + 1}</p>
                      <p className="text-xs text-nx-muted mb-1"><span className="text-cyan-400">Input:</span> <code className="font-mono">{tc.input}</code></p>
                      <p className="text-xs text-nx-muted mb-1"><span className="text-green-400">Output:</span> <code className="font-mono">{tc.expectedOutput}</code></p>
                      {tc.explanation && <p className="text-xs text-nx-muted mt-1">💬 {tc.explanation}</p>}
                    </div>
                  ))}
                </div>
              )}

              {problem.hint && (
                <div className="mt-4 p-4 bg-yellow-400/5 border border-yellow-400/20 rounded-xl">
                  <p className="text-yellow-400 text-xs font-semibold mb-1">💡 Hint</p>
                  <p className="text-gray-300 text-sm">{problem.hint}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'approach' && (
            <div>
              <h2 className="text-white font-bold mb-4">💡 How to Approach</h2>
              <div className="bg-[#0d1117] border border-nx-border rounded-xl p-4 mb-4">
                <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-line">{problem.approach || 'No approach available yet.'}</p>
              </div>
              {problem.hint && (
                <div className="mt-4 p-4 bg-cyan-400/5 border border-cyan-400/20 rounded-xl">
                  <p className="text-cyan-400 text-xs font-semibold mb-2">🧠 Key Concept</p>
                  <p className="text-gray-300 text-sm">{problem.hint}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'complexity' && (
            <div>
              <h2 className="text-white font-bold mb-4">⏱ Time & Space Complexity</h2>
              <div className="bg-[#161b22] border border-nx-border rounded-xl p-5 mb-4">
                <p className="text-nx-muted text-xs">Time Complexity</p>
                <p className="text-cyan-400 font-bold text-xl font-mono">{problem.timeComplexity}</p>
              </div>
              <div className="bg-[#161b22] border border-nx-border rounded-xl p-5">
                <p className="text-nx-muted text-xs">Space Complexity</p>
                <p className="text-purple-400 font-bold text-xl font-mono">{problem.spaceComplexity}</p>
              </div>
            </div>
          )}

          {activeTab === 'notes' && (
            <div>
              <h2 className="text-white font-bold mb-3">📝 My Notes</h2>
              {!user && <p className="text-yellow-400 text-xs mb-3">⚠️ Login to save notes</p>}
              <textarea value={note} onChange={e => setNote(e.target.value)}
                placeholder="Write your notes here..."
                className="w-full h-48 bg-[#0d1117] border border-nx-border rounded-xl p-4 text-sm text-nx-text placeholder-gray-600 focus:outline-none focus:border-cyan-400 resize-none" />
              <button onClick={saveNote} disabled={!user}
                className={`mt-3 w-full py-2 rounded-xl text-sm font-semibold transition ${
                  noteSaved ? 'bg-green-400 text-black' : 'bg-cyan-400 text-black hover:bg-cyan-300 disabled:opacity-40'
                }`}>
                {noteSaved ? '✅ Saved!' : '💾 Save Note'}
              </button>
            </div>
          )}

          {activeTab === 'discussion' && <Discussion problemId={id} />}
        </div>
      </div>

      {/* ── Right Panel ── */}
      <div className="flex-1 flex flex-col bg-[#0d1117] min-w-0">

        {/* Toolbar */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-nx-border bg-[#161b22] flex-shrink-0">
          {/* Language selector */}
          <div className="flex gap-1">
            {LANGUAGES.map(l => (
              <button key={l.value} onClick={() => switchLang(l)}
                className={`px-3 py-1 rounded text-xs font-medium transition ${
                  lang.value === l.value ? 'bg-cyan-400 text-black' : 'text-nx-muted hover:text-nx-text'
                }`}>
                {l.label}
              </button>
            ))}
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 items-center">
            <button onClick={() => setShowCustomInput(v => !v)}
              className="text-xs text-nx-muted hover:text-nx-text px-3 py-1.5 border border-nx-border rounded-lg transition">
              {showCustomInput ? '▼ Input' : '▶ Input'}
            </button>
            <button onClick={handleRun} disabled={running || submitting}
              className="px-4 py-1.5 text-xs font-semibold border border-gray-600 text-nx-text rounded-lg hover:border-gray-400 transition disabled:opacity-50">
              {running ? '⏳ Running...' : '▶ Run'}
            </button>
            <button onClick={handleSubmit} disabled={running || submitting}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition disabled:opacity-50 ${
                solved
                  ? 'bg-green-400 text-black'
                  : 'bg-cyan-400 text-black hover:bg-cyan-300'
              }`}>
              {submitting ? '⏳ Judging...' : solved ? '✅ Solved!' : 'Submit'}
            </button>
          </div>
        </div>

        {/* Custom stdin input (collapsible) */}
        {showCustomInput && (
          <div className="border-b border-nx-border bg-[#0d1117] px-4 py-2 flex-shrink-0">
            <p className="text-xs text-nx-muted mb-1">Custom stdin (passed to your program)</p>
            <textarea
              value={customInput}
              onChange={e => setCustomInput(e.target.value)}
              placeholder="Enter input here..."
              rows={3}
              className="w-full bg-[#161b22] border border-nx-border rounded-lg p-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-400 resize-none"
            />
          </div>
        )}

        {/* Monaco Editor */}
        <div className="flex-1 overflow-hidden">
          <Editor
            height="100%"
            language={lang.monaco}
            value={code}
            onChange={v => setCode(v || '')}
            theme="vs-dark"
            onMount={e => { editorRef.current = e }}
            loading={
              <div className="bg-[#0d1117] h-full flex items-center justify-center">
                <span className="text-nx-muted text-sm animate-pulse">Loading editor...</span>
              </div>
            }
            options={{
              minimap:                { enabled: false },
              fontSize:               14,
              scrollBeyondLastLine:   false,
              lineNumbers:            'on',
              fontFamily:             '"Fira Code", "Cascadia Code", monospace',
              renderLineHighlight:    'line',
              overviewRulerBorder:    false,
              tabSize:                4,
              automaticLayout:        true,
            }}
          />
        </div>

        {/* Output / Results Panel */}
        {(runResult || submitResult) && (
          <div className="border-t border-nx-border bg-[#161b22] flex flex-col flex-shrink-0" style={{ maxHeight: '45%' }}>
            {/* Panel tabs */}
            <div className="flex border-b border-nx-border">
              <button onClick={() => setActiveResultTab('output')}
                className={`px-4 py-2 text-xs font-semibold transition ${activeResultTab === 'output' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-nx-muted hover:text-nx-text'}`}>
                Output
              </button>
              {submitResult && (
                <button onClick={() => setActiveResultTab('testcases')}
                  className={`px-4 py-2 text-xs font-semibold transition ${activeResultTab === 'testcases' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-nx-muted hover:text-nx-text'}`}>
                  Test Cases {submitResult.results ? `(${submitResult.results.filter(r => r.status === 'Accepted').length}/${submitResult.results.length})` : ''}
                </button>
              )}
            </div>

            <div className="overflow-y-auto p-4 space-y-3">
              {/* Verdict banner (submit only) */}
              {submitResult?.verdict && (
                <div className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border text-sm font-bold ${verdictStyle}`}>
                  <span>
                    {submitResult.verdict === 'Accepted' ? '✅' : submitResult.verdict === 'Wrong Answer' ? '❌' : '⚠️'}
                    {' '}{submitResult.verdict}
                  </span>
                  {submitResult.testsPassed !== undefined && (
                    <span className="font-normal text-xs opacity-75 ml-auto">
                      {submitResult.testsPassed}/{submitResult.testsTotal} tests passed
                      {submitResult.time ? ` · ${submitResult.time}` : ''}
                    </span>
                  )}
                </div>
              )}

              {/* Run output */}
              {activeResultTab === 'output' && runResult && (
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`text-xs font-bold ${VERDICT_COLOR[runResult.status] || 'text-nx-muted'}`}>
                      {runResult.status || 'Error'}
                    </span>
                    {runResult.time && <span className="text-xs text-nx-muted">⏱ {runResult.time}s</span>}
                  </div>
                  {runResult.compileOutput && (
                    <pre className="text-orange-400 text-xs font-mono whitespace-pre-wrap mb-2 bg-orange-400/5 border border-orange-400/20 rounded-lg p-3">
                      {runResult.compileOutput}
                    </pre>
                  )}
                  {runResult.stdout && (
                    <pre className="text-green-300 text-xs font-mono whitespace-pre-wrap bg-[#0d1117] border border-nx-border rounded-lg p-3">
                      {runResult.stdout}
                    </pre>
                  )}
                  {runResult.stderr && (
                    <pre className="text-red-400 text-xs font-mono whitespace-pre-wrap mt-2 bg-red-400/5 border border-red-400/20 rounded-lg p-3">
                      {runResult.stderr}
                    </pre>
                  )}
                  {!runResult.stdout && !runResult.stderr && !runResult.compileOutput && (
                    <p className="text-nx-muted text-xs">(no output)</p>
                  )}
                </div>
              )}

              {/* Per-test-case results (submit mode) */}
              {activeResultTab === 'testcases' && submitResult?.results && (
                <div className="space-y-2">
                  {/* Compile error shown once if applicable */}
                  {submitResult.results[0]?.stderr?.includes('error') && submitResult.verdict === 'Compilation Error' && (
                    <pre className="text-orange-400 text-xs font-mono whitespace-pre-wrap bg-orange-400/5 border border-orange-400/20 rounded-lg p-3">
                      {submitResult.results[0].stderr}
                    </pre>
                  )}
                  {submitResult.results.map((r, i) => (
                    <div key={i} className={`rounded-xl border p-3 ${
                      r.status === 'Accepted'
                        ? 'bg-green-400/5 border-green-400/20'
                        : 'bg-red-400/5 border-red-400/20'
                    }`}>
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-xs font-bold ${r.status === 'Accepted' ? 'text-green-400' : 'text-red-400'}`}>
                          {r.status === 'Accepted' ? '✅' : '❌'} Test {i + 1} — {r.status}
                        </span>
                        {r.time && <span className="text-xs text-nx-muted">⏱ {r.time}s</span>}
                      </div>
                      {/* Show expected vs actual for visible (sample) test cases */}
                      {r.expectedOutput !== undefined && r.status !== 'Accepted' && (
                        <div className="mt-1 space-y-1">
                          <p className="text-xs text-nx-muted">
                            <span className="text-cyan-400">Expected:</span>{' '}
                            <code className="font-mono">{r.expectedOutput}</code>
                          </p>
                          <p className="text-xs text-nx-muted">
                            <span className="text-red-400">Got:</span>{' '}
                            <code className="font-mono">{r.stdout || '(empty)'}</code>
                          </p>
                        </div>
                      )}
                      {r.stderr && r.status !== 'Accepted' && (
                        <pre className="text-red-400 text-xs font-mono whitespace-pre-wrap mt-1 opacity-70 max-h-20 overflow-y-auto">
                          {r.stderr}
                        </pre>
                      )}
                      {/* Hidden test case: just pass/fail, no expected output */}
                      {r.expectedOutput === undefined && r.status === 'Accepted' && (
                        <p className="text-xs text-nx-muted">Hidden test — passed</p>
                      )}
                      {r.expectedOutput === undefined && r.status !== 'Accepted' && (
                        <p className="text-xs text-nx-muted">Hidden test — failed</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Submit error (no test cases seeded or backend error) */}
              {submitResult?.error && (
                <p className="text-red-400 text-xs">{submitResult.error}</p>
              )}
            </div>
          </div>
        )}
      </div>

      <AIChatbot problemTitle={problem?.title} problemDescription={problem?.description} code={code} language={lang.value} />

      {/* Badge notification */}
      {newBadges.length > 0 && (
        <div className="fixed top-20 right-6 z-50 space-y-3">
          {newBadges.map((b, i) => (
            <div key={i} className="bg-gradient-to-r from-yellow-400/20 to-orange-400/20 border border-yellow-400/40 rounded-2xl px-5 py-4 shadow-2xl animate-bounce flex items-center gap-3 max-w-xs">
              <span className="text-3xl">{b.icon}</span>
              <div>
                <p className="text-yellow-400 font-black text-sm">🏅 Badge Earned!</p>
                <p className="text-white font-semibold text-sm">{b.name}</p>
                <p className="text-nx-muted text-xs">{b.description}</p>
              </div>
              <button onClick={() => setNewBadges([])} className="ml-auto text-nx-muted hover:text-nx-text">✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
