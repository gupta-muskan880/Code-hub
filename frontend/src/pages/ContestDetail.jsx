import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import { Clock, Trophy } from 'lucide-react'

const API = 'http://localhost:5000'

const LANGUAGES = [
  { label: 'Python',     value: 'python' },
  { label: 'C++',        value: 'cpp' },
  { label: 'Java',       value: 'java' },
  { label: 'JavaScript', value: 'javascript' },
]

const VERDICT_COLOR = {
  'Accepted':          'text-green-400 bg-green-400/10 border-green-400/30',
  'Wrong Answer':      'text-red-400 bg-red-400/10 border-red-400/30',
  'Compilation Error': 'text-orange-400 bg-orange-400/10 border-orange-400/30',
  'Runtime Error':     'text-red-400 bg-red-400/10 border-red-400/30',
  'Time Limit Exceeded': 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30',
}

function formatCountdown(ms) {
  if (ms <= 0) return '00:00:00'
  const totalSecs = Math.floor(ms / 1000)
  const hrs = Math.floor(totalSecs / 3600)
  const mins = Math.floor((totalSecs % 3600) / 60)
  const secs = totalSecs % 60
  return [hrs, mins, secs].map(v => String(v).padStart(2, '0')).join(':')
}

export default function ContestDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, token } = useAuth()

  const [contest, setContest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedProblem, setSelectedProblem] = useState(0)
  const [code, setCode] = useState('')
  const [language, setLanguage] = useState('python')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const [score, setScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(null)

  useEffect(() => {
    if (!token) { navigate('/contests'); return }
    axios
      .get(`${API}/api/contests/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then(res => {
        const c = res.data
        setContest(c)
        // Redirect if not live or user not registered
        const isLive = c.status === 'live'
        const inRegistrations = Array.isArray(c.registrations) && user &&
          c.registrations.some(r => (r._id || r).toString() === user.id)
        if (!isLive || !inRegistrations) {
          navigate('/contests')
        }
      })
      .catch(() => navigate('/contests'))
      .finally(() => setLoading(false))
  }, [id, token, user, navigate])

  // Countdown from endTime
  useEffect(() => {
    if (!contest?.endTime) return
    const tick = () => {
      const diff = new Date(contest.endTime).getTime() - Date.now()
      setTimeLeft(diff)
    }
    tick()
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [contest])

  async function handleSubmit() {
    if (!contest || submitting) return
    const problem = contest.problems[selectedProblem]
    setSubmitting(true)
    setResult(null)
    try {
      const res = await axios.post(
        `${API}/api/contests/${id}/submit`,
        { problemId: problem.problemId, code, language },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setResult(res.data)
      if (res.data.scoreEarned) {
        setScore(prev => prev + res.data.scoreEarned)
      }
    } catch (err) {
      setResult({ verdict: err.response?.data?.message || 'Submission error' })
    } finally {
      setSubmitting(false)
    }
  }

  const maxScore = contest
    ? contest.problems.reduce((sum, p) => sum + (p.points ?? 0), 0)
    : 0

  if (loading) {
    return (
      <div className="pt-14 min-h-screen flex items-center justify-center" style={{ backgroundColor: '#090D14' }}>
        <div className="text-nx-muted text-sm animate-pulse">Loading contest…</div>
      </div>
    )
  }

  if (!contest) return null

  const currentProblem = contest.problems[selectedProblem]

  return (
    <div className="pt-12 min-h-screen flex flex-col" style={{ backgroundColor: '#090D14' }}>

      {/* Fixed header bar */}
      <div
        className="fixed top-0 left-0 right-0 h-12 flex items-center justify-between px-4 z-40 border-b border-nx-border"
        style={{ background: '#111827' }}
      >
        <div className="flex items-center gap-3">
          <span className="font-display font-semibold text-sm text-nx-text truncate max-w-xs">
            {contest.title}
          </span>
          <span className="text-xs text-nx-muted hidden sm:inline">
            Score: <span className="text-nx-cyan font-semibold">{score}</span>/{maxScore}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-nx-muted" />
          <span
            className={`font-mono text-sm font-semibold ${
              timeLeft !== null && timeLeft < 600000 ? 'text-red-400' : 'text-nx-text'
            }`}
          >
            {timeLeft !== null ? formatCountdown(timeLeft) : '—'}
          </span>
        </div>
      </div>

      {/* Main split layout */}
      <div className="flex flex-col md:flex-row flex-1 overflow-hidden" style={{ height: 'calc(100vh - 48px)' }}>

        {/* Left panel: problem statement */}
        <div className="flex flex-col w-full md:w-1/2 border-r border-nx-border overflow-hidden">
          {/* Problem tabs */}
          <div className="flex border-b border-nx-border flex-shrink-0 overflow-x-auto" style={{ background: '#111827' }}>
            {contest.problems.map((p, i) => (
              <button
                key={i}
                onClick={() => { setSelectedProblem(i); setResult(null) }}
                className={`px-3 py-2 text-xs font-mono whitespace-nowrap transition-colors ${
                  selectedProblem === i
                    ? 'border-b-2 border-nx-cyan text-nx-cyan'
                    : 'text-nx-muted hover:text-nx-text'
                }`}
              >
                P{i + 1} · {p.points ?? 0}pt
              </button>
            ))}
          </div>

          {/* Problem content */}
          <div className="overflow-y-auto p-4 flex-1">
            {currentProblem ? (
              <>
                <h2 className="font-display font-bold text-base text-nx-text mb-2">
                  {currentProblem.title || `Problem ${selectedProblem + 1}`}
                </h2>
                {currentProblem.description && (
                  <p className="text-nx-muted text-sm leading-relaxed whitespace-pre-wrap">
                    {currentProblem.description}
                  </p>
                )}
                <div className="mt-4 flex items-center gap-2">
                  <span className="text-xs text-nx-muted">Points:</span>
                  <span className="text-xs font-semibold text-nx-cyan">{currentProblem.points ?? 0}</span>
                </div>
              </>
            ) : (
              <p className="text-nx-muted text-sm">No problem data.</p>
            )}
          </div>
        </div>

        {/* Right panel: editor + result */}
        <div className="flex flex-col w-full md:w-1/2 overflow-hidden">
          {/* Toolbar */}
          <div
            className="flex items-center justify-between gap-3 px-3 py-2 border-b border-nx-border flex-shrink-0"
            style={{ background: '#111827' }}
          >
            <select
              value={language}
              onChange={e => setLanguage(e.target.value)}
              className="text-xs text-nx-text border border-nx-border rounded-lg px-2 py-1 focus:outline-none focus:border-nx-cyan/50 transition-colors"
              style={{ background: '#090D14' }}
            >
              {LANGUAGES.map(l => (
                <option key={l.value} value={l.value}>{l.label}</option>
              ))}
            </select>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold text-nx-bg transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #22D3EE, #38bdf8)' }}
            >
              {submitting ? 'Submitting…' : 'Submit'}
            </button>
          </div>

          {/* Monaco Editor */}
          <div className="flex-1 min-h-0">
            <Editor
              height="100%"
              language={language === 'cpp' ? 'cpp' : language}
              value={code}
              onChange={v => setCode(v ?? '')}
              theme="vs-dark"
              options={{
                fontSize: 13,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                wordWrap: 'on',
              }}
            />
          </div>

          {/* Result panel */}
          {result && (
            <div
              className="p-3 border-t border-nx-border flex-shrink-0"
              style={{ background: '#111827' }}
            >
              <div className="flex items-center gap-2">
                <span className="text-xs text-nx-muted">Verdict:</span>
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${
                    VERDICT_COLOR[result.verdict] || 'text-nx-muted border-nx-border'
                  }`}
                >
                  {result.verdict || 'Unknown'}
                </span>
                {result.scoreEarned > 0 && (
                  <span className="text-xs text-nx-cyan font-semibold ml-2">
                    +{result.scoreEarned} pts
                  </span>
                )}
              </div>
              {result.message && (
                <p className="text-xs text-nx-muted mt-1">{result.message}</p>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
