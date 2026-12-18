import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import axios from 'axios'
import api from '../api'
import toast from 'react-hot-toast'
import {
  ChevronLeft,
  Play,
  Send,
  RotateCcw,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  BookOpen,
  Lightbulb,
  Code2,
  MessageSquare,
  History,
  FlaskConical,
  Terminal,
  CheckCircle2,
  XCircle,
  Clock,
  Cpu,
  ChevronDown,
  ChevronUp,
  StickyNote,
  Loader2,
  Wand2,
  Footprints,
  ChevronRight,
  Variable,
  AlertTriangle,
  Sparkles,
} from 'lucide-react'
import Discussion from '../components/Discussion'

// ─── Constants ────────────────────────────────────────────────────────────────

const LANGUAGES = [
  { id: 'javascript', label: 'JavaScript', monacoLang: 'javascript' },
  { id: 'python',     label: 'Python',     monacoLang: 'python'     },
  { id: 'cpp',        label: 'C++',        monacoLang: 'cpp'        },
  { id: 'java',       label: 'Java',       monacoLang: 'java'       },
]

const DEFAULT_CODE = {
  javascript: `// Write your solution here
function solution(input) {
  // your code
}
`,
  python: `# Write your solution here
def solution(input):
    # your code
    pass
`,
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    // your code
    return 0;
}
`,
  java: `import java.util.*;

public class Solution {
    public static void main(String[] args) {
        // your code
    }
}
`,
}

const DIFFICULTY_COLORS = {
  Easy:   'text-emerald-400 bg-emerald-400/10',
  Medium: 'text-amber-400  bg-amber-400/10',
  Hard:   'text-rose-400   bg-rose-400/10',
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getCodeKey = (problemId, lang) => `nexqode_code_${problemId}_${lang}`
const getNoteKey = (problemId)        => `nexqode_note_${problemId}`

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const map = {
    Accepted:            'text-emerald-400 bg-emerald-400/10 border-emerald-400/30',
    'Wrong Answer':      'text-rose-400   bg-rose-400/10   border-rose-400/30',
    'Time Limit':        'text-amber-400  bg-amber-400/10  border-amber-400/30',
    'Memory Limit':      'text-amber-400  bg-amber-400/10  border-amber-400/30',
    'Runtime Error':     'text-orange-400 bg-orange-400/10 border-orange-400/30',
    'Compilation Error': 'text-red-400    bg-red-400/10    border-red-400/30',
  }
  const cls = map[status] || 'text-slate-400 bg-slate-400/10 border-slate-400/30'
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${cls}`}>
      {status}
    </span>
  )
}

function TestCaseRow({ tc, index, result }) {
  const [open, setOpen] = useState(index === 0)
  const passed = result ? result.passed : null

  return (
    <div className="border border-[#2a2d3a] rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className={`w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium transition-colors
          ${passed === true  ? 'bg-emerald-900/20 text-emerald-300' :
            passed === false ? 'bg-rose-900/20    text-rose-300'    :
                               'bg-[#1a1d2e]      text-slate-300'}`}
      >
        <span className="flex items-center gap-2">
          {passed === true  && <CheckCircle2 size={14} className="text-emerald-400" />}
          {passed === false && <XCircle      size={14} className="text-rose-400"    />}
          Case {index + 1}
        </span>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {open && (
        <div className="px-4 py-3 space-y-2 bg-[#12141f] text-xs font-mono">
          <div>
            <span className="text-slate-500">Input:</span>
            <pre className="mt-1 text-slate-300 whitespace-pre-wrap">{tc.input}</pre>
          </div>
          <div>
            <span className="text-slate-500">Expected:</span>
            <pre className="mt-1 text-slate-300 whitespace-pre-wrap">{tc.expectedOutput}</pre>
          </div>
          {result?.actualOutput != null && (
            <div>
              <span className="text-slate-500">Got:</span>
              <pre className={`mt-1 whitespace-pre-wrap ${result.passed ? 'text-emerald-300' : 'text-rose-300'}`}>
                {result.actualOutput}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ProblemDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  // Problem data
  const [problem,     setProblem]     = useState(null)
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState(null)

  // Editor
  const [language,    setLanguage]    = useState('javascript')
  const [code,        setCode]        = useState(DEFAULT_CODE['javascript'])
  const [fontSize,    setFontSize]    = useState(14)
  const [fullscreen,  setFullscreen]  = useState(false)
  const [autoSaved,   setAutoSaved]   = useState(false)
  const autoSaveTimer = useRef(null)

  // Left panel tabs
  const [leftTab,     setLeftTab]     = useState('description')
  const [noteText,    setNoteText]    = useState('')

  // Bottom panel
  const [bottomTab,   setBottomTab]   = useState('testcases')
  const [bottomOpen,  setBottomOpen]  = useState(true)

  // Run / Submit state
  const [running,     setRunning]     = useState(false)
  const [submitting,  setSubmitting]  = useState(false)
  const [runResult,   setRunResult]   = useState(null)
  const [submitResult,setSubmitResult]= useState(null)
  const [customInput, setCustomInput] = useState('')

  // Submissions history
  const [submissions,     setSubmissions]     = useState([])
  const [subsLoading,     setSubsLoading]     = useState(false)

  // AI Dry Run
  const [dryRunLoading,   setDryRunLoading]   = useState(false)
  const [dryRunResult,    setDryRunResult]    = useState(null)   // { steps[], finalOutput, summary }
  const [dryRunError,     setDryRunError]     = useState(null)
  const [dryRunStep,      setDryRunStep]      = useState(0)
  const dryRunIntervalRef = useRef(null)

  // AI Review panel
  const [reviewLoading,   setReviewLoading]   = useState(false)
  const [reviewResult,    setReviewResult]    = useState(null)   // string
  const [reviewError,     setReviewError]     = useState(null)
  const [reviewOpen,      setReviewOpen]      = useState(false)

  // ── Fetch problem ──────────────────────────────────────────────────────────

  useEffect(() => {
    const fetchProblem = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await axios.get(`/api/problems/${id}`)
        setProblem(res.data)
        // Seed custom input from first sample test case
        const firstInput = res.data.testCases?.find(tc => !tc.isHidden)?.input || ''
        setCustomInput(firstInput)
      } catch (err) {
        setError(err.response?.data?.message || 'Problem not found')
      } finally {
        setLoading(false)
      }
    }
    fetchProblem()
  }, [id])

  // ── Restore code / notes from localStorage ────────────────────────────────

  useEffect(() => {
    const saved = localStorage.getItem(getCodeKey(id, language))
    setCode(saved || DEFAULT_CODE[language] || '')
    setNoteText(localStorage.getItem(getNoteKey(id)) || '')
  }, [id, language])

  // ── Auto-save code (1-second debounce) ────────────────────────────────────

  const handleCodeChange = useCallback((val) => {
    setCode(val || '')
    clearTimeout(autoSaveTimer.current)
    autoSaveTimer.current = setTimeout(() => {
      localStorage.setItem(getCodeKey(id, language), val || '')
      setAutoSaved(true)
      setTimeout(() => setAutoSaved(false), 2000)
    }, 1000)
  }, [id, language])

  const handleLanguageChange = (lang) => {
    // Save current code before switching
    localStorage.setItem(getCodeKey(id, language), code)
    setLanguage(lang)
  }

  const handleResetCode = () => {
    if (!window.confirm('Reset code to default? This cannot be undone.')) return
    const def = DEFAULT_CODE[language] || ''
    setCode(def)
    localStorage.removeItem(getCodeKey(id, language))
    toast.success('Code reset to default')
  }

  // ── Fetch submissions (lazy — only when tab opens) ────────────────────────

  useEffect(() => {
    if (leftTab !== 'submissions') return
    const fetchSubs = async () => {
      setSubsLoading(true)
      try {
        const token = localStorage.getItem('token')
        const res = await axios.get(`/api/submissions/problem/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        setSubmissions(Array.isArray(res.data) ? res.data : [])
      } catch {
        setSubmissions([])
      } finally {
        setSubsLoading(false)
      }
    }
    fetchSubs()
  }, [leftTab, id])

  // ── Save note ─────────────────────────────────────────────────────────────

  useEffect(() => {
    const timer = setTimeout(() => {
      localStorage.setItem(getNoteKey(id), noteText)
    }, 800)
    return () => clearTimeout(timer)
  }, [noteText, id])

  // ── Run code ──────────────────────────────────────────────────────────────

  const handleRun = async () => {
    if (!code.trim()) return toast.error('Write some code first!')
    setRunning(true)
    setRunResult(null)
    setBottomTab('output')
    setBottomOpen(true)

    try {
      const res = await axios.post('/api/execute', {
        code,
        language,
        stdin: customInput,
      })
      setRunResult({ type: 'run', data: res.data })
    } catch (err) {
      setRunResult({ type: 'error', message: err.response?.data?.error || 'Execution failed' })
      toast.error('Execution failed')
    } finally {
      setRunning(false)
    }
  }

  // ── Submit code ───────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    if (!code.trim()) return toast.error('Write some code first!')
    const token = localStorage.getItem('token')
    if (!token) return toast.error('Please log in to submit')

    setSubmitting(true)
    setSubmitResult(null)
    setBottomTab('output')
    setBottomOpen(true)

    const toastId = toast.loading('Judging your solution…')

    try {
      const res = await axios.post(
        '/execute/submit',
        { code, language, problemId: id },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      const data = res.data
      setSubmitResult(data)

      if (data.status === 'Accepted') {
        toast.success(`✅ Accepted! ${data.testsPassed}/${data.totalTests} tests passed`, { id: toastId, duration: 5000 })
      } else {
        toast.error(`❌ ${data.status}`, { id: toastId, duration: 5000 })
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Submission failed'
      setSubmitResult({ status: 'Error', message: msg })
      toast.error(msg, { id: toastId })
    } finally {
      setSubmitting(false)
    }
  }

  // ── AI Dry Run ────────────────────────────────────────────────────────────

  const handleDryRun = async () => {
    if (!code.trim()) return toast.error('Write some code first!')
    // Clear previous state
    setDryRunResult(null)
    setDryRunError(null)
    setDryRunStep(0)
    clearInterval(dryRunIntervalRef.current)
    setDryRunLoading(true)
    setBottomTab('dryrun')
    setBottomOpen(true)

    try {
      const res = await api.post('/ai/dryrun', {
        code,
        language: LANGUAGES.find(l => l.id === language)?.label || 'JavaScript',
        input: customInput || '',
        problemTitle: problem?.title || '',
      })
      if (res.data?.unavailable) {
        setDryRunError(res.data.error || 'AI could not trace this code.')
      } else {
        setDryRunResult(res.data)
        setDryRunStep(0)
      }
    } catch (err) {
      setDryRunError(err.response?.data?.error || 'Dry run failed. Try again.')
    } finally {
      setDryRunLoading(false)
    }
  }

  const dryRunPlayPause = useRef(false)
  const handleDryRunPlay = () => {
    if (!dryRunResult) return
    dryRunPlayPause.current = true
    dryRunIntervalRef.current = setInterval(() => {
      setDryRunStep(prev => {
        if (prev >= dryRunResult.steps.length - 1) {
          clearInterval(dryRunIntervalRef.current)
          dryRunPlayPause.current = false
          return prev
        }
        return prev + 1
      })
    }, 900)
  }

  const handleDryRunPause = () => {
    clearInterval(dryRunIntervalRef.current)
    dryRunPlayPause.current = false
  }

  const handleDryRunReset = () => {
    clearInterval(dryRunIntervalRef.current)
    dryRunPlayPause.current = false
    setDryRunStep(0)
  }

  // Cleanup interval on unmount
  useEffect(() => () => clearInterval(dryRunIntervalRef.current), [])

  // ── AI Review ─────────────────────────────────────────────────────────────

  const handleReview = async () => {
    if (!code.trim()) return toast.error('Write some code first!')
    setReviewResult(null)
    setReviewError(null)
    setReviewLoading(true)
    setReviewOpen(true)

    try {
      const res = await api.post('/ai/chat', {
        message: 'Review my code for correctness, edge cases, and time/space complexity.',
        mode: 'review',
        userCode: code.slice(0, 3000),
        problemTitle: problem?.title || '',
        problemDescription: problem?.description?.slice(0, 300) || '',
        language: LANGUAGES.find(l => l.id === language)?.label || 'JavaScript',
      })
      setReviewResult(res.data?.reply || 'No feedback returned.')
    } catch (err) {
      setReviewError(err.response?.data?.reply || err.response?.data?.error || 'Review failed. Try again.')
    } finally {
      setReviewLoading(false)
    }
  }

  // ── Visible test cases ────────────────────────────────────────────────────

  const visibleTestCases = problem?.testCases?.filter(tc => !tc.isHidden) || []

  // ─────────────────────────────────────────────────────────────────────────
  // Render helpers
  // ─────────────────────────────────────────────────────────────────────────

  const leftTabs = [
    { key: 'description', icon: BookOpen,      label: 'Description'  },
    { key: 'hints',       icon: Lightbulb,     label: 'Hints'        },
    { key: 'editorial',   icon: Code2,         label: 'Editorial'    },
    { key: 'notes',       icon: StickyNote,    label: 'Notes'        },
    { key: 'submissions', icon: History,       label: 'Submissions'  },
    { key: 'discussion',  icon: MessageSquare, label: 'Discussion'   },
  ]

  const bottomTabs = [
    { key: 'testcases',   icon: FlaskConical, label: 'Test Cases'     },
    { key: 'custominput', icon: Terminal,     label: 'Custom Input'   },
    { key: 'output',      icon: Terminal,     label: 'Output'         },
    { key: 'dryrun',      icon: Footprints,   label: 'Dry Run'        },
  ]

  // ─────────────────────────────────────────────────────────────────────────
  // Loading / Error states
  // ─────────────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="pt-16 min-h-screen bg-[#0B1017] flex items-center justify-center">
        <Loader2 className="animate-spin text-[#22D3EE]" size={40} />
      </div>
    )
  }

  if (error || !problem) {
    return (
      <div className="pt-16 min-h-screen bg-[#0B1017] flex flex-col items-center justify-center gap-4 text-slate-400">
        <XCircle size={48} className="text-rose-500" />
        <p className="text-lg">{error || 'Problem not found'}</p>
        <button
          onClick={() => navigate('/problems')}
          className="px-4 py-2 rounded-lg bg-[#22D3EE] text-[#0B1017] font-bold hover:bg-[#38BDF8] transition-colors"
        >
          Back to Problems
        </button>
      </div>
    )
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Main layout
  // ─────────────────────────────────────────────────────────────────────────

  const monacoLang = LANGUAGES.find(l => l.id === language)?.monacoLang || 'javascript'

  return (
    <div className={`bg-[#0B1017] text-[#F8FAFC] flex flex-col ${fullscreen ? 'fixed inset-0 z-50' : 'pt-16 h-screen'}`}>

      {/* ── Top Bar ─────────────────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-4 py-2.5 bg-[#111923] border-b border-[#263342] shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/problems')}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <span className="font-semibold text-sm truncate max-w-xs">{problem.title}</span>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded ${DIFFICULTY_COLORS[problem.difficulty] || 'text-slate-400'}`}>
            {problem.difficulty}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRun}
            disabled={running || submitting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-700 hover:bg-slate-600 text-sm font-medium transition-colors disabled:opacity-50"
          >
            {running ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
            Run
          </button>
          <button
            onClick={handleReview}
            disabled={reviewLoading || running || submitting}
            title="AI code review"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-violet-700/80 hover:bg-violet-600 text-white text-sm font-medium transition-colors disabled:opacity-50"
          >
            {reviewLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            Review
          </button>
          <button
            onClick={handleSubmit}
            disabled={running || submitting}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#22D3EE] hover:bg-[#38BDF8] text-[#0B1017] text-sm font-bold transition-colors disabled:opacity-50"
          >
            {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            Submit
          </button>
        </div>
      </header>

      {/* ── Main 3-column split ─────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* LEFT — Problem panel */}
        <aside className="w-[420px] min-w-[300px] flex flex-col border-r border-[#2a2d3a] overflow-hidden">

          {/* Tab bar */}
          <div className="flex border-b border-[#2a2d3a] bg-[#12141f] overflow-x-auto shrink-0">
            {leftTabs.map(({ key, icon: Icon, label }) => (
              <button
                key={key}
                onClick={() => setLeftTab(key)}
                className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium whitespace-nowrap border-b-2 transition-colors
                  ${leftTab === key
                    ? 'border-blue-500 text-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-300'}`}
              >
                <Icon size={13} />
                {label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto p-4 text-sm leading-relaxed">

            {/* ── Description ── */}
            {leftTab === 'description' && (
              <div className="space-y-5">
                <div>
                  <h1 className="text-lg font-bold text-white mb-2">{problem.title}</h1>
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded ${DIFFICULTY_COLORS[problem.difficulty]}`}>
                      {problem.difficulty}
                    </span>
                    {problem.tags?.map(tag => (
                      <span key={tag} className="text-xs px-2 py-0.5 rounded bg-slate-700/60 text-slate-400">{tag}</span>
                    ))}
                  </div>
                  <p className="text-slate-300 whitespace-pre-wrap">{problem.description}</p>
                </div>

                {problem.examples?.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-white">Examples</h3>
                    {problem.examples.map((ex, i) => (
                      <div key={i} className="rounded-lg bg-[#1a1d2e] p-4 font-mono text-xs space-y-2">
                        <div><span className="text-slate-500">Input:  </span><span className="text-slate-200">{ex.input}</span></div>
                        <div><span className="text-slate-500">Output: </span><span className="text-slate-200">{ex.output}</span></div>
                        {ex.explanation && (
                          <div><span className="text-slate-500">Explain: </span><span className="text-slate-400">{ex.explanation}</span></div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {problem.constraints?.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-white mb-2">Constraints</h3>
                    <ul className="list-disc list-inside space-y-1 text-slate-400 font-mono text-xs">
                      {problem.constraints.map((c, i) => <li key={i}>{c}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* ── Hints ── */}
            {leftTab === 'hints' && (
              <div className="space-y-3">
                <p className="text-slate-500 text-xs">Hints are revealed one at a time to guide you without spoiling the solution.</p>
                {problem.hints?.length > 0
                  ? problem.hints.map((hint, i) => (
                    <details key={i} className="rounded-lg border border-[#263342] overflow-hidden">
                      <summary className="px-4 py-2.5 cursor-pointer text-amber-400 font-medium text-sm bg-[#111923] flex items-center gap-2">
                        <Lightbulb size={14} aria-hidden="true" />
                        <span>Hint {i + 1}</span>
                      </summary>
                      <p className="px-4 py-3 text-slate-300 text-sm">{hint}</p>
                    </details>
                  ))
                  : problem.hint
                  ? (
                    <details open className="rounded-lg border border-[#263342] overflow-hidden">
                      <summary className="px-4 py-2.5 cursor-pointer text-amber-400 font-medium text-sm bg-[#111923] flex items-center gap-2">
                        <Lightbulb size={14} aria-hidden="true" />
                        <span>Hint 1</span>
                      </summary>
                      <p className="px-4 py-3 text-slate-300 text-sm">{problem.hint}</p>
                    </details>
                  )
                  : <p className="text-slate-500">No hints available for this problem.</p>
                }
              </div>
            )}

            {/* ── Editorial ── */}
            {leftTab === 'editorial' && (
              <div>
                {problem.editorial
                  ? <div className="text-slate-300 whitespace-pre-wrap">{problem.editorial}</div>
                  : (
                    <div className="text-center py-10 text-slate-500">
                      <Code2 size={36} className="mx-auto mb-3 opacity-40" />
                      <p>Editorial not yet available.</p>
                      <p className="text-xs mt-1">Try solving it yourself first.</p>
                    </div>
                  )
                }
              </div>
            )}

            {/* ── Notes ── */}
            {leftTab === 'notes' && (
              <div className="h-full flex flex-col gap-2">
                <p className="text-slate-500 text-xs">Your notes are saved locally to this browser.</p>
                <textarea
                  value={noteText}
                  onChange={e => setNoteText(e.target.value)}
                  placeholder="Jot down your approach, complexity analysis, edge cases…"
                  className="flex-1 min-h-[300px] w-full bg-[#1a1d2e] border border-[#2a2d3a] rounded-lg p-3 text-sm text-slate-200 placeholder-slate-600 resize-none focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>
            )}

            {/* ── Submissions ── */}
            {leftTab === 'submissions' && (
              <div>
                {subsLoading ? (
                  <div className="flex justify-center py-10">
                    <Loader2 className="animate-spin text-blue-500" size={28} />
                  </div>
                ) : submissions.length === 0 ? (
                  <div className="text-center py-10 text-slate-500">
                    <History size={36} className="mx-auto mb-3 opacity-40" />
                    <p>No submissions yet.</p>
                    <p className="text-xs mt-1">Submit a solution to see your history here.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {submissions.map((sub, i) => (
                      <div key={sub._id || i} className="flex items-center justify-between rounded-lg bg-[#1a1d2e] border border-[#2a2d3a] px-4 py-3">
                        <div className="space-y-0.5">
                          <StatusBadge status={sub.status} />
                          <p className="text-xs text-slate-500 mt-1">
                            {sub.language} · {sub.testsPassed ?? '?'}/{sub.totalTests ?? '?'} tests
                          </p>
                        </div>
                        <span className="text-xs text-slate-600">
                          {sub.createdAt ? new Date(sub.createdAt).toLocaleDateString() : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Discussion ── */}
            {leftTab === 'discussion' && (
              <Discussion problemId={id} />
            )}
          </div>
        </aside>

        {/* RIGHT — Editor + Bottom panel */}
        <div className="flex-1 flex flex-col overflow-hidden">

          {/* Editor toolbar */}
          <div className="flex items-center justify-between px-3 py-2 bg-[#12141f] border-b border-[#2a2d3a] shrink-0">
            <div className="flex items-center gap-2">
              {/* Language selector */}
              <select
                value={language}
                onChange={e => handleLanguageChange(e.target.value)}
                className="bg-[#1a1d2e] border border-[#2a2d3a] text-slate-300 text-xs rounded px-2 py-1 focus:outline-none focus:border-blue-500"
              >
                {LANGUAGES.map(l => (
                  <option key={l.id} value={l.id}>{l.label}</option>
                ))}
              </select>

              {/* Font size */}
              <div className="flex items-center gap-1 bg-[#1a1d2e] border border-[#2a2d3a] rounded px-1">
                <button
                  onClick={() => setFontSize(s => Math.max(10, s - 1))}
                  className="p-1 text-slate-400 hover:text-white"
                  title="Decrease font size"
                >
                  <Minus size={12} />
                </button>
                <span className="text-xs text-slate-400 w-5 text-center select-none">{fontSize}</span>
                <button
                  onClick={() => setFontSize(s => Math.min(24, s + 1))}
                  className="p-1 text-slate-400 hover:text-white"
                  title="Increase font size"
                >
                  <Plus size={12} />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Auto-save indicator */}
              {autoSaved && (
                <span className="text-xs text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 size={12} /> Auto-saved
                </span>
              )}

              {/* Dry Run shortcut button */}
              <button
                onClick={() => { setBottomTab('dryrun'); setBottomOpen(true); if (!dryRunResult) handleDryRun() }}
                disabled={dryRunLoading}
                title="AI Dry Run — step-by-step trace"
                className="flex items-center gap-1 px-2 py-1 text-xs text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded transition-colors disabled:opacity-50"
              >
                {dryRunLoading ? <Loader2 size={11} className="animate-spin" /> : <Footprints size={11} />}
                Dry Run
              </button>

              {/* Reset code */}
              <button
                onClick={handleResetCode}
                className="p-1.5 text-slate-500 hover:text-slate-200 transition-colors rounded hover:bg-slate-700"
                title="Reset code"
              >
                <RotateCcw size={14} />
              </button>

              {/* Full-screen toggle */}
              <button
                onClick={() => setFullscreen(f => !f)}
                className="p-1.5 text-slate-500 hover:text-slate-200 transition-colors rounded hover:bg-slate-700"
                title={fullscreen ? 'Exit fullscreen' : 'Fullscreen editor'}
              >
                {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
            </div>
          </div>

          {/* Monaco Editor */}
          <div className="flex-1 overflow-hidden">
            <Editor
              height="100%"
              language={monacoLang}
              value={code}
              onChange={handleCodeChange}
              theme="vs-dark"
              options={{
                fontSize,
                minimap:         { enabled: false },
                scrollBeyondLastLine: false,
                wordWrap:        'on',
                tabSize:         2,
                automaticLayout: true,
                padding:         { top: 12 },
                fontFamily:      "'JetBrains Mono', 'Fira Code', monospace",
                fontLigatures:   true,
              }}
            />
          </div>

          {/* AI Review Panel — slides in above bottom panel when active */}
          {reviewOpen && (
            <div className="border-t border-violet-500/30 bg-[#0f0d1a] flex flex-col shrink-0 max-h-52">
              <div className="flex items-center justify-between px-4 py-2 border-b border-violet-500/20 bg-[#130f1f]">
                <span className="text-xs font-bold text-violet-300 flex items-center gap-1.5">
                  <Sparkles size={12} aria-hidden="true" />
                  AI Code Review
                </span>
                <button
                  onClick={() => setReviewOpen(false)}
                  className="text-slate-500 hover:text-slate-200 p-1 rounded"
                  aria-label="Close review panel"
                >
                  <XCircle size={14} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 text-xs text-slate-300 leading-relaxed">
                {reviewLoading && (
                  <div className="flex items-center gap-2 text-violet-300">
                    <Loader2 size={13} className="animate-spin" />
                    <span>Analysing your code…</span>
                  </div>
                )}
                {reviewError && !reviewLoading && (
                  <div className="flex items-start gap-2 text-rose-300">
                    <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                    <span>{reviewError}</span>
                  </div>
                )}
                {reviewResult && !reviewLoading && (
                  <div className="whitespace-pre-wrap">{reviewResult}</div>
                )}
              </div>
            </div>
          )}

          {/* ── Bottom Panel ───────────────────────────────────────────── */}
          <div
            className={`border-t border-[#2a2d3a] bg-[#0f111c] flex flex-col transition-all duration-200
              ${bottomOpen ? 'h-56' : 'h-9'}`}
          >
            {/* Bottom tab bar */}
            <div className="flex items-center border-b border-[#2a2d3a] bg-[#12141f] shrink-0">
              {bottomTabs.map(({ key, icon: Icon, label }) => (
                <button
                  key={key}
                  onClick={() => { setBottomTab(key); setBottomOpen(true) }}
                  className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors
                    ${bottomTab === key
                      ? 'border-blue-500 text-blue-400'
                      : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                >
                  <Icon size={12} />
                  {label}
                </button>
              ))}
              <div className="ml-auto flex items-center pr-2">
                <button
                  onClick={() => setBottomOpen(o => !o)}
                  className="p-1 text-slate-500 hover:text-slate-300"
                  title={bottomOpen ? 'Collapse' : 'Expand'}
                >
                  {bottomOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                </button>
              </div>
            </div>

            {/* Bottom content */}
            {bottomOpen && (
              <div className="flex-1 overflow-y-auto p-3 text-xs">

                {/* Test Cases */}
                {bottomTab === 'testcases' && (
                  <div className="space-y-2">
                    {visibleTestCases.length === 0 ? (
                      <p className="text-slate-500">No visible test cases for this problem.</p>
                    ) : (
                      visibleTestCases.map((tc, i) => {
                        const tcResult = submitResult?.results?.[i] || null
                        return <TestCaseRow key={i} tc={tc} index={i} result={tcResult} />
                      })
                    )}
                  </div>
                )}

                {/* Custom Input */}
                {bottomTab === 'custominput' && (
                  <div className="space-y-2">
                    <p className="text-slate-500">Custom stdin passed to your program when you click Run.</p>
                    <textarea
                      value={customInput}
                      onChange={e => setCustomInput(e.target.value)}
                      placeholder="Enter custom input here…"
                      rows={4}
                      className="w-full bg-[#1a1d2e] border border-[#2a2d3a] rounded p-2 text-slate-200 font-mono placeholder-slate-600 resize-none focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}

                {/* Output */}
                {bottomTab === 'output' && (
                  <div className="space-y-3">

                    {/* Loading state */}
                    {(running || submitting) && (
                      <div className="flex items-center gap-2 text-slate-400">
                        <Loader2 size={14} className="animate-spin" />
                        {submitting ? 'Judging…' : 'Running…'}
                      </div>
                    )}

                    {/* Submit result */}
                    {submitResult && !submitting && (
                      <div className={`rounded-lg p-3 border ${
                        submitResult.status === 'Accepted'
                          ? 'bg-emerald-900/20 border-emerald-700/40'
                          : 'bg-rose-900/20 border-rose-700/40'
                      }`}>
                        <div className="flex items-center gap-2 mb-2">
                          <StatusBadge status={submitResult.status} />
                          {submitResult.testsPassed != null && (
                            <span className="text-slate-400">
                              {submitResult.testsPassed}/{submitResult.totalTests} tests passed
                            </span>
                          )}
                        </div>

                        {submitResult.executionTime && (
                          <div className="flex gap-4 text-slate-500 mb-2">
                            <span className="flex items-center gap-1"><Clock size={11} /> {submitResult.executionTime}ms</span>
                            {submitResult.memoryUsed && (
                              <span className="flex items-center gap-1"><Cpu size={11} /> {submitResult.memoryUsed}KB</span>
                            )}
                          </div>
                        )}

                        {submitResult.message && (
                          <pre className="text-rose-300 whitespace-pre-wrap font-mono mt-1">
                            {submitResult.message}
                          </pre>
                        )}

                        {/* Per test case results */}
                        {submitResult.results?.length > 0 && (
                          <div className="mt-3 space-y-1">
                            {submitResult.results.map((r, i) => (
                              <div key={i} className="flex items-center gap-2">
                                {r.passed
                                  ? <CheckCircle2 size={12} className="text-emerald-400" />
                                  : <XCircle      size={12} className="text-rose-400"    />
                                }
                                <span className={r.passed ? 'text-emerald-300' : 'text-rose-300'}>
                                  Test {i + 1}: {r.passed ? 'Passed' : r.error || 'Failed'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Run result */}
                    {runResult && !running && (
                      <div>
                        {runResult.type === 'error' ? (
                          <pre className="text-rose-300 whitespace-pre-wrap font-mono bg-rose-900/10 border border-rose-700/30 rounded p-3">
                            {runResult.message}
                          </pre>
                        ) : (
                          <div className="space-y-2">
                            {runResult.data?.executionTime && (
                              <div className="flex gap-4 text-slate-500 text-xs">
                                <span className="flex items-center gap-1"><Clock size={11} /> {runResult.data.executionTime}ms</span>
                                {runResult.data.memoryUsed && (
                                  <span className="flex items-center gap-1"><Cpu size={11} /> {runResult.data.memoryUsed}KB</span>
                                )}
                              </div>
                            )}
                            <pre className="text-slate-200 whitespace-pre-wrap font-mono bg-[#1a1d2e] border border-[#2a2d3a] rounded p-3">
                              {runResult.data?.output || runResult.data?.stdout || '(no output)'}
                            </pre>
                            {(runResult.data?.stderr || runResult.data?.error) && (
                              <pre className="text-rose-300 whitespace-pre-wrap font-mono bg-rose-900/10 border border-rose-700/30 rounded p-3">
                                {runResult.data.stderr || runResult.data.error}
                              </pre>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                {/* Dry Run */}
                {bottomTab === 'dryrun' && (
                  <div className="space-y-3">
                    {/* Controls row */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={handleDryRun}
                        disabled={dryRunLoading}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold hover:bg-amber-500/25 transition-colors disabled:opacity-50"
                      >
                        {dryRunLoading
                          ? <Loader2 size={12} className="animate-spin" />
                          : <Wand2 size={12} />}
                        {dryRunResult ? 'Re-run Trace' : 'Generate Trace'}
                      </button>
                      {dryRunResult && (
                        <>
                          <button onClick={() => setDryRunStep(s => Math.max(0, s - 1))} disabled={dryRunStep === 0} className="p-1.5 rounded border border-[#2a2d3a] text-slate-400 hover:text-white disabled:opacity-30" aria-label="Previous step">
                            <ChevronLeft size={12} />
                          </button>
                          <span className="text-xs text-slate-400 font-mono tabular-nums">Step {dryRunStep + 1} / {dryRunResult.steps.length}</span>
                          <button onClick={() => setDryRunStep(s => Math.min(dryRunResult.steps.length - 1, s + 1))} disabled={dryRunStep === dryRunResult.steps.length - 1} className="p-1.5 rounded border border-[#2a2d3a] text-slate-400 hover:text-white disabled:opacity-30" aria-label="Next step">
                            <ChevronRight size={12} />
                          </button>
                          <button onClick={handleDryRunPlay}  className="px-2 py-1 rounded border border-emerald-500/30 text-emerald-400 text-xs hover:bg-emerald-500/10">Play</button>
                          <button onClick={handleDryRunPause} className="px-2 py-1 rounded border border-[#2a2d3a] text-slate-400 text-xs hover:bg-slate-700">Pause</button>
                          <button onClick={handleDryRunReset} className="px-2 py-1 rounded border border-[#2a2d3a] text-slate-400 text-xs hover:bg-slate-700">Reset</button>
                        </>
                      )}
                    </div>
                    {dryRunLoading && (
                      <div className="flex items-center gap-2 text-amber-300 py-2">
                        <Loader2 size={14} className="animate-spin" />
                        <span className="text-xs">AI is tracing your code…</span>
                      </div>
                    )}
                    {dryRunError && !dryRunLoading && (
                      <div className="flex items-start gap-2 rounded-lg bg-rose-900/20 border border-rose-700/30 p-3 text-rose-300">
                        <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                        <span className="text-xs">{dryRunError}</span>
                      </div>
                    )}
                    {dryRunResult && !dryRunLoading && (() => {
                      const step = dryRunResult.steps[dryRunStep]
                      if (!step) return null
                      return (
                        <div className="space-y-2">
                          <div className="rounded-lg bg-amber-900/20 border border-amber-500/30 px-3 py-2">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider">Line {step.line}</span>
                            </div>
                            <code className="text-amber-200 font-mono text-xs">{step.code}</code>
                            {step.note && <p className="text-slate-400 text-[11px] mt-1.5 leading-relaxed">{step.note}</p>}
                          </div>
                          {Object.keys(step.variables || {}).length > 0 && (
                            <div className="rounded-lg bg-[#1a1d2e] border border-[#2a2d3a] px-3 py-2">
                              <div className="flex items-center gap-1.5 mb-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                <Variable size={10} /> Variables
                              </div>
                              <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                                {Object.entries(step.variables).map(([k, v]) => (
                                  <div key={k} className="flex items-center gap-1.5 text-xs font-mono">
                                    <span className="text-[#22D3EE]">{k}</span>
                                    <span className="text-slate-500">=</span>
                                    <span className="text-emerald-300 truncate">{String(v)}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          {dryRunStep === dryRunResult.steps.length - 1 && dryRunResult.summary && (
                            <div className="rounded-lg bg-emerald-900/15 border border-emerald-500/25 px-3 py-2 text-xs text-emerald-300 leading-relaxed">
                              <span className="font-bold">Output: </span>
                              <span className="font-mono">{dryRunResult.finalOutput || '—'}</span>
                              <p className="text-slate-400 mt-1">{dryRunResult.summary}</p>
                            </div>
                          )}
                          <div className="w-full h-1 bg-[#1a1d2e] rounded-full overflow-hidden">
                            <div className="h-full bg-amber-400 rounded-full transition-all duration-300" style={{ width: `${((dryRunStep + 1) / dryRunResult.steps.length) * 100}%` }} />
                          </div>
                        </div>
                      )
                    })()}
                    {!dryRunResult && !dryRunLoading && !dryRunError && (
                      <div className="text-center py-6 text-slate-500">
                        <Footprints size={28} className="mx-auto mb-2 opacity-30" />
                        <p className="text-xs">Click <strong className="text-amber-400">Generate Trace</strong> to step through your code line by line.</p>
                      </div>
                    )}
                  </div>
                )}

                    {/* Empty state */}
                    {!runResult && !submitResult && !running && !submitting && (
                      <p className="text-slate-600">Run or Submit your code to see output here.</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
