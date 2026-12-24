import { useState, useEffect, useCallback } from 'react'
import {
  Brain,
  CalendarClock,
  CheckCircle2,
  Lock,
  Unlock,
  RefreshCw,
  Trash2,
  Target,
  AlertTriangle,
  Sparkles,
} from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api'

export default function LearningHub() {
  const [tab, setTab] = useState('readiness')
  const [loading, setLoading] = useState(true)
  const [readiness, setReadiness] = useState(null)
  const [mistakes, setMistakes] = useState([])
  const [revisions, setRevisions] = useState({ dueToday: [], overdue: [], upcoming: [], intervals: [1, 3, 7, 15, 30] })
  const [plan, setPlan] = useState(null)
  const [dailyMinutes, setDailyMinutes] = useState(90)
  const [targetRole, setTargetRole] = useState('Software Engineer')
  const [weakTopicsInput, setWeakTopicsInput] = useState('Arrays, Trees, Dynamic Programming')

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [rRes, mRes, revRes, pRes] = await Promise.all([
        api.get('/api/learning/readiness'),
        api.get('/api/learning/mistakes'),
        api.get('/api/learning/revisions'),
        api.get('/api/learning/study-plan'),
      ])
      setReadiness(rRes.data)
      setMistakes(mRes.data?.records || [])
      setRevisions(revRes.data || { dueToday: [], overdue: [], upcoming: [], intervals: [1, 3, 7, 15, 30] })
      setPlan(pRes.data?.plan || null)
      if (pRes.data?.plan?.dailyMinutes) setDailyMinutes(pRes.data.plan.dailyMinutes)
      if (pRes.data?.plan?.targetRole) setTargetRole(pRes.data.plan.targetRole)
    } catch {
      toast.error('Failed to load learning hub data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const scanMistakes = async () => {
    try {
      const res = await api.post('/api/learning/mistakes/scan')
      toast.success(`Scanned submissions: ${res.data?.createdCount || 0} new mistake records.`)
      await loadAll()
    } catch {
      toast.error('Could not scan submissions.')
    }
  }

  const updateMistakeStatus = async (id, reviewStatus) => {
    try {
      await api.patch(`/api/learning/mistakes/${id}`, { reviewStatus })
      await loadAll()
    } catch {
      toast.error('Failed to update status.')
    }
  }

  const deleteMistake = async (id) => {
    try {
      await api.delete(`/api/learning/mistakes/${id}`)
      setMistakes((prev) => prev.filter((m) => m._id !== id))
      toast.success('Mistake record deleted.')
    } catch {
      toast.error('Failed to delete record.')
    }
  }

  const reviewItem = async (id, rating) => {
    try {
      await api.post(`/api/learning/revisions/${id}/review`, { rating })
      toast.success(`Scheduled next review (${rating}).`)
      await loadAll()
    } catch {
      toast.error('Could not record review.')
    }
  }

  const generatePlan = async (e) => {
    e.preventDefault()
    try {
      const weakTopics = weakTopicsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      const res = await api.post('/api/learning/study-plan/generate', {
        targetRole,
        dailyMinutes: Number(dailyMinutes) || 90,
        weakTopics,
      })
      setPlan(res.data?.plan || null)
      toast.success('Study plan updated (completed & locked tasks preserved).')
      await loadAll()
    } catch {
      toast.error('Could not generate study plan.')
    }
  }

  const toggleTask = async (taskId, patch) => {
    try {
      const res = await api.patch(`/api/learning/study-plan/tasks/${taskId}`, patch)
      setPlan(res.data?.plan || null)
      loadAll()
    } catch {
      toast.error('Failed to update task.')
    }
  }

  const tabs = [
    { id: 'readiness', label: 'Placement Readiness', icon: Target },
    { id: 'mistakes', label: `Mistake Memory (${mistakes.length})`, icon: Brain },
    { id: 'revisions', label: `Smart Revision (${(revisions.dueToday?.length || 0) + (revisions.overdue?.length || 0)})`, icon: CalendarClock },
    { id: 'planner', label: 'Study Planner', icon: Sparkles },
  ]

  return (
    <div className="pt-20 pb-16 min-h-screen bg-nq-bg text-nq-text px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold">NexQode Learning Hub</h1>
            <p className="text-xs text-nq-muted mt-1">
              Connected progress across Mistake Intelligence, Spaced Repetition (1/3/7/15/30d), Study Planner, and Placement Readiness.
            </p>
          </div>
          <button
            onClick={loadAll}
            className="px-3.5 py-2 rounded-lg border border-nq-border bg-nq-card text-xs font-semibold hover:border-nq-border-strong inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-nq-border pb-3">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors ${
                tab === id
                  ? 'bg-cyan-50 border-cyan-300 text-cyan-800 dark:bg-[#22D3EE]/15 dark:border-[#22D3EE]/40 dark:text-[#22D3EE]'
                  : 'bg-nq-card border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-nq-border dark:text-nq-muted dark:hover:text-nq-text'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-nq-muted">Loading learning workspace…</div>
        ) : (
          <>
            {tab === 'readiness' && readiness && (
              <div className="space-y-5">
                <div className="p-6 rounded-2xl border border-nq-border bg-nq-card flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-nq-muted font-semibold">Verified Practice Indicator</p>
                    <p className="text-4xl font-extrabold text-cyan-700 dark:text-[#22D3EE] mt-1 font-mono">{readiness.overallScore}/100</p>
                    <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 dark:bg-transparent dark:border-transparent dark:px-0 dark:py-0 dark:text-amber-300/90 mt-2 inline-flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300/90 shrink-0" />
                      {readiness.disclaimer}
                    </p>
                  </div>
                  <div className="text-xs text-nq-muted space-y-1">
                    <div>Pending revisions: <strong className="text-nq-text">{readiness.pendingRevisions}</strong></div>
                    <div>Active streak: <strong className="text-nq-text">{readiness.breakdown.consistency.streakDays} days</strong></div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'DSA Practice', score: readiness.breakdown.practice.score, sub: `${readiness.breakdown.practice.solvedCount}/${readiness.breakdown.practice.target} solved` },
                    { label: 'Judge Accuracy', score: readiness.breakdown.accuracy.score, sub: readiness.breakdown.accuracy.ratePercent != null ? `${readiness.breakdown.accuracy.ratePercent}% accepted` : 'No judged runs yet' },
                    { label: 'Consistency', score: readiness.breakdown.consistency.score, sub: `${readiness.breakdown.consistency.streakDays}/${readiness.breakdown.consistency.targetDays} streak days` },
                    { label: 'Study Plan', score: readiness.breakdown.studyPlan.score, sub: `${readiness.breakdown.studyPlan.completedTasks}/${readiness.breakdown.studyPlan.totalTasks} tasks done` },
                  ].map((card) => (
                    <div key={card.label} className="p-5 rounded-xl border border-nq-border bg-nq-card">
                      <p className="text-xs text-nq-muted font-semibold">{card.label}</p>
                      <p className="text-2xl font-bold font-mono text-nq-text mt-1">{card.score}%</p>
                      <p className="text-[11px] text-nq-subtle mt-1">{card.sub}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'mistakes' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-nq-muted">Deterministic records derived from verified failed judge submissions.</p>
                  <button
                    onClick={scanMistakes}
                    className="px-3.5 py-2 rounded-lg bg-violet-50 border border-violet-200 text-violet-800 hover:bg-violet-100 dark:bg-[#8B5CF6]/20 dark:border-[#8B5CF6]/40 dark:text-violet-300 text-xs font-semibold dark:hover:bg-[#8B5CF6]/30"
                  >
                    Scan Failed Submissions
                  </button>
                </div>
                {mistakes.length === 0 ? (
                  <div className="p-8 rounded-xl border border-nq-border bg-nq-card text-center text-xs text-nq-muted">
                    No mistake records yet. Run &ldquo;Scan Failed Submissions&rdquo; after judged attempts.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {mistakes.map((m) => (
                      <div key={m._id} className="p-4 rounded-xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm">{m.problemTitle}</span>
                            <span className="text-[11px] px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-500/10 dark:border-rose-500/30 dark:text-rose-300">{m.category}</span>
                            <span className="text-[11px] px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-700 dark:bg-slate-500/10 dark:border-slate-500/30 dark:text-slate-300">Confidence: {m.confidence}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button onClick={() => updateMistakeStatus(m._id, 'reviewed')} className="text-[11px] px-2 py-1 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:bg-transparent dark:border-emerald-500/30 dark:text-emerald-300 dark:hover:bg-emerald-500/10">Mark Reviewed</button>
                            <button onClick={() => updateMistakeStatus(m._id, 'disputed')} className="text-[11px] px-2 py-1 rounded border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-transparent dark:border-amber-500/30 dark:text-amber-300 dark:hover:bg-amber-500/10">Dispute</button>
                            <button onClick={() => deleteMistake(m._id)} aria-label="Delete mistake" className="p-1 text-slate-600 hover:text-rose-700 dark:text-slate-400 dark:hover:text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </div>
                        <p className="text-xs text-nq-muted">{m.evidence} · {m.explanation}</p>
                        <p className="text-xs text-emerald-800 dark:text-emerald-300/90">Suggestion: {m.suggestedCorrection}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'revisions' && (
              <div className="space-y-4">
                <p className="text-xs text-nq-muted">
                  Spaced repetition intervals: {(revisions.intervals || [1, 3, 7, 15, 30]).join(', ')} days (UTC).
                </p>
                {[...(revisions.overdue || []), ...(revisions.dueToday || []), ...(revisions.upcoming || [])].length === 0 ? (
                  <div className="p-8 rounded-xl border border-nq-border bg-nq-card text-center text-xs text-nq-muted">
                    Your spaced-repetition queue is empty.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {[...(revisions.overdue || []), ...(revisions.dueToday || []), ...(revisions.upcoming || [])].map((item) => (
                      <div key={item._id} className="p-4 rounded-xl border border-nq-border bg-nq-card flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold">{item.title}</p>
                          <p className="text-[11px] text-nq-muted">
                            {item.topic} · Interval: {item.intervalDays}d · Mastery: {item.mastery}% · Due: {new Date(item.dueAt).toISOString().slice(0, 10)}
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          {['again', 'hard', 'good', 'easy'].map((rating) => (
                            <button
                              key={rating}
                              onClick={() => reviewItem(item._id, rating)}
                              className="px-2.5 py-1 rounded border border-nq-border bg-nq-surface text-[11px] font-semibold capitalize hover:border-[#22D3EE]"
                            >
                              {rating}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'planner' && (
              <div className="space-y-5">
                <form onSubmit={generatePlan} className="p-5 rounded-xl border border-nq-border bg-nq-card grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] text-nq-muted mb-1">Target Role</label>
                    <input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="w-full rounded-lg bg-nq-bg border border-nq-border px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-nq-muted mb-1">Daily Minutes</label>
                    <input type="number" min={15} max={480} value={dailyMinutes} onChange={(e) => setDailyMinutes(e.target.value)} className="w-full rounded-lg bg-nq-bg border border-nq-border px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-nq-muted mb-1">Weak Topics (comma-separated)</label>
                    <input value={weakTopicsInput} onChange={(e) => setWeakTopicsInput(e.target.value)} className="w-full rounded-lg bg-nq-bg border border-nq-border px-3 py-2 text-xs" />
                  </div>
                  <button type="submit" className="px-4 py-2 rounded-lg bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] text-xs font-bold dark:hover:bg-[#38BDF8]">
                    Generate Plan
                  </button>
                </form>

                {plan?.tasks?.length > 0 ? (
                  <div className="space-y-2">
                    {plan.tasks.map((task) => (
                      <div key={task.id} className="p-3.5 rounded-xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <button onClick={() => toggleTask(task.id, { completed: !task.completed })} className={task.completed ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'}>
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <div>
                            <p className={`text-xs font-semibold ${task.completed ? 'line-through text-nq-subtle' : 'text-nq-text'}`}>{task.title}</p>
                            <p className="text-[11px] text-nq-muted">{task.category} · {task.topic} · ~{task.estimatedMinutes} min</p>
                          </div>
                        </div>
                        <button
                          onClick={() => toggleTask(task.id, { locked: !task.locked })}
                          title={task.locked ? 'Unlock task' : 'Lock task (preserved on regeneration)'}
                          className={`p-1.5 rounded border ${task.locked ? 'border-amber-200 bg-amber-50 text-amber-800 dark:bg-transparent dark:border-amber-500/40 dark:text-amber-400' : 'border-slate-300 text-slate-600 dark:border-nq-border dark:text-nq-muted'}`}
                        >
                          {task.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 rounded-xl border border-nq-border bg-nq-card text-center text-xs text-nq-muted">
                    No study plan generated yet. Configure your goals above and click Generate Plan.
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
