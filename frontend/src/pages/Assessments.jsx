import { useEffect, useState, useRef } from 'react'
import { Clock, Play, CheckCircle2, XCircle, ClipboardCheck, History } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api'
import { useAuth } from '../context/AuthContext'

export default function Assessments() {
  const { user } = useAuth()
  const [templates, setTemplates] = useState([])
  const [disclaimer, setDisclaimer] = useState('')
  const [history, setHistory] = useState([])
  const [active, setActive] = useState(null)
  const [answers, setAnswers] = useState({})
  const [idx, setIdx] = useState(0)
  const [remaining, setRemaining] = useState(0)
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const autoSubmittedRef = useRef(false)

  const loadData = async () => {
    try {
      const t = await api.get('/api/assessments/templates')
      setTemplates(t.data.templates || [])
      setDisclaimer(t.data.disclaimer || '')
      if (user) {
        const h = await api.get('/api/assessments/history/me')
        setHistory(h.data.attempts || [])
      }
    } catch {
      toast.error('Failed to load assessments')
    }
  }

  useEffect(() => {
    loadData()
  }, [user])

  useEffect(() => {
    if (!active) return
    autoSubmittedRef.current = false
    const tick = () => {
      const left = Math.max(0, Math.floor((new Date(active.expiresAt).getTime() - Date.now()) / 1000))
      setRemaining(left)
      if (left === 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true
        submitAttempt(true)
      }
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [active?._id])

  const startTest = async (templateId) => {
    if (!user) {
      toast.error('Please sign in to take a timed placement assessment')
      return
    }
    setBusy(true)
    setResult(null)
    try {
      const res = await api.post('/api/assessments/start', { templateId })
      setActive(res.data.attempt)
      setAnswers({})
      setIdx(0)
    } catch {
      toast.error('Could not start assessment')
    } finally {
      setBusy(false)
    }
  }

  const submitAttempt = async (isAuto = false) => {
    if (!active) return
    setBusy(true)
    try {
      const res = await api.post(`/api/assessments/${active._id}/submit`, { answers })
      setResult(res.data.attempt)
      setActive(null)
      toast.success(isAuto ? 'Time up — assessment auto-submitted' : 'Assessment submitted & graded')
      loadData()
    } catch {
      toast.error('Failed to submit assessment')
    } finally {
      setBusy(false)
    }
  }

  const fmt = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`

  if (active) {
    const q = active.questions[idx]
    return (
      <div className="min-h-screen pt-24 pb-16 px-4 bg-nq-bg text-nq-text">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 mb-6 rounded-xl border border-nq-border bg-nq-surface">
            <div>
              <h1 className="font-bold text-lg">{active.title}</h1>
              <p className="text-xs text-nq-muted">Question {idx + 1} of {active.questions.length} · Section: {q.section.toUpperCase()}</p>
            </div>
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono text-sm ${
              remaining < 60 ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-400' : 'border-nq-border bg-nq-bg'
            }`}>
              <Clock className="w-4 h-4" />
              {fmt(remaining)}
            </div>
          </div>

          <div className="grid lg:grid-cols-4 gap-6">
            <div className="lg:col-span-3 p-6 rounded-2xl border border-nq-border bg-nq-surface">
              <div className="text-xs uppercase tracking-wider text-nq-accent font-semibold mb-2">{q.topic}</div>
              <p className="text-base font-medium mb-5">{q.prompt}</p>
              <div className="space-y-2.5">
                {q.options.map((opt, optIdx) => {
                  const selected = answers[q.questionId] === optIdx
                  return (
                    <button
                      key={optIdx}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.questionId]: optIdx }))}
                      className={`w-full text-left p-3.5 rounded-xl border text-sm transition-colors ${
                        selected ? 'border-nq-accent bg-nq-accent/10 text-nq-text font-medium' : 'border-nq-border bg-nq-bg hover:border-nq-muted'
                      }`}
                    >
                      {opt}
                    </button>
                  )
                })}
              </div>
              <div className="flex items-center justify-between mt-6">
                <button disabled={idx === 0} onClick={() => setIdx((i) => i - 1)} className="px-4 py-2 rounded-lg border border-nq-border text-sm disabled:opacity-40">
                  Previous
                </button>
                <div className="flex gap-2">
                  {idx < active.questions.length - 1 && (
                    <button onClick={() => setIdx((i) => i + 1)} className="px-4 py-2 rounded-lg bg-nq-surface border border-nq-border text-sm font-medium hover:border-nq-accent">
                      Next
                    </button>
                  )}
                  <button disabled={busy} onClick={() => submitAttempt(false)} className="px-5 py-2 rounded-lg bg-nq-accent text-white dark:text-slate-950 text-sm font-semibold">
                    Submit Test
                  </button>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-nq-border bg-nq-surface">
              <h2 className="text-xs font-semibold text-nq-muted uppercase tracking-wider mb-3">Question Palette</h2>
              <div className="grid grid-cols-5 gap-2">
                {active.questions.map((item, i) => {
                  const answered = answers[item.questionId] !== undefined
                  return (
                    <button
                      key={item.questionId}
                      onClick={() => setIdx(i)}
                      className={`h-9 rounded-lg text-xs font-semibold border ${
                        i === idx
                          ? 'border-nq-accent ring-1 ring-nq-accent'
                          : answered
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-500/20 dark:border-emerald-500/40 dark:text-emerald-400'
                          : 'bg-nq-bg border-nq-border text-nq-muted'
                      }`}
                    >
                      {i + 1}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen pt-24 pb-16 px-4 sm:px-6 lg:px-8 bg-nq-bg text-nq-text">
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <ClipboardCheck className="w-7 h-7 text-nq-accent" />
            Placement Assessment Simulator
          </h1>
          <p className="text-sm text-nq-muted mt-1">{disclaimer || 'Server-timed mock tests scored authoritatively on the backend.'}</p>
        </div>

        {result && (
          <div className="p-6 rounded-2xl border border-nq-accent/40 bg-nq-surface space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">Result: {result.title}</h2>
                <p className="text-sm text-nq-muted">Score: {result.score} / {result.totalQuestions} ({result.percentage}%) · {result.status}</p>
              </div>
              <button onClick={() => setResult(null)} className="text-xs px-3 py-1.5 rounded-lg border border-nq-border">Close</button>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              {Object.entries(result.sectionBreakdown || {}).map(([sec, s]) => (
                <div key={sec} className="p-3 rounded-xl bg-nq-bg border border-nq-border text-sm">
                  <div className="text-xs uppercase text-nq-muted">{sec}</div>
                  <div className="font-bold mt-0.5">{s.correct} / {s.total}</div>
                </div>
              ))}
            </div>
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {(result.questions || []).map((q, i) => (
                <div key={q.questionId} className="p-3 rounded-lg bg-nq-bg border border-nq-border text-xs">
                  <div className="flex items-start gap-2">
                    {q.isCorrect ? <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 text-rose-700 dark:text-rose-400 shrink-0 mt-0.5" />}
                    <div>
                      <p className="font-medium text-nq-text">{i + 1}. {q.prompt}</p>
                      <p className="text-nq-muted mt-1">Correct: {q.options[q.correctIndex]} — {q.explanation}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-5">
          {templates.map((t) => (
            <div key={t.id} className="p-6 rounded-2xl border border-nq-border bg-nq-surface flex flex-col justify-between gap-4">
              <div>
                <h2 className="font-bold text-lg">{t.title}</h2>
                <p className="text-sm text-nq-muted mt-1">{t.description}</p>
                <div className="flex flex-wrap gap-2 mt-3 text-xs text-nq-muted">
                  <span className="px-2 py-0.5 rounded bg-nq-bg border border-nq-border">{t.durationMinutes} min</span>
                  {t.counts.cs > 0 && <span className="px-2 py-0.5 rounded bg-nq-bg border border-nq-border">CS: {t.counts.cs}</span>}
                  {t.counts.aptitude > 0 && <span className="px-2 py-0.5 rounded bg-nq-bg border border-nq-border">Apt: {t.counts.aptitude}</span>}
                  {t.counts.verbal > 0 && <span className="px-2 py-0.5 rounded bg-nq-bg border border-nq-border">Verbal: {t.counts.verbal}</span>}
                </div>
              </div>
              <button
                disabled={busy}
                onClick={() => startTest(t.id)}
                className="w-full py-2.5 rounded-xl bg-nq-accent text-white dark:text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90"
              >
                <Play className="w-4 h-4" />
                Start Mock Test
              </button>
            </div>
          ))}
        </div>

        {user && (
          <div className="p-6 rounded-2xl border border-nq-border bg-nq-surface">
            <h2 className="font-bold flex items-center gap-2 mb-4"><History className="w-4 h-4 text-nq-accent" /> Attempt History</h2>
            {history.length === 0 ? (
              <p className="text-sm text-nq-muted">No completed assessments yet.</p>
            ) : (
              <div className="space-y-2">
                {history.map((h) => (
                  <div key={h._id} className="p-3 rounded-xl bg-nq-bg border border-nq-border flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div>
                      <span className="font-medium">{h.title}</span>
                      <span className="text-xs text-nq-muted ml-2">{new Date(h.startedAt).toLocaleString()}</span>
                    </div>
                    <div className="font-semibold text-nq-accent">{h.score}/{h.totalQuestions} ({h.percentage}%)</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
