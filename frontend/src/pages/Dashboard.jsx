import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Flame,
  Code2,
  Trophy,
  Zap,
  Sparkles,
  Clock,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  BarChart3,
  Layers,
  Crown,
  Award,
  Mic,
  Brain,
  AlertCircle,
  RefreshCw,
  TrendingDown,
  ChevronRight,
} from 'lucide-react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import { BadgeGlyph } from './Badges'

const diffStyle = {
  Easy: 'text-emerald-800 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/30',
  Medium: 'text-amber-800 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/30',
  Hard: 'text-rose-800 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/10 dark:border-rose-500/30',
}

import { VERDICT_STYLES } from '../utils/languages'

const statusColor = VERDICT_STYLES

export default function Dashboard() {
  const { user, token } = useAuth()

  const [daily, setDaily] = useState(null)
  const [dailyLoading, setDailyLoading] = useState(true)
  const [timeLeft, setTimeLeft] = useState('')
  const [totals, setTotals] = useState({ total: 0, Easy: 0, Medium: 0, Hard: 0 })
  const [stats, setStats] = useState({
    solved: 0,
    streak: 0,
    easyCount: 0,
    mediumCount: 0,
    hardCount: 0,
    bookmarks: 0,
    badges: [],
  })
  const [recentSubs, setRecentSubs] = useState([])
  const [loading, setLoading] = useState(true)

  // AI Mistake Memory
  const [mistakes, setMistakes] = useState([])
  const [mistakesLoading, setMistakesLoading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [mistakesError, setMistakesError] = useState(null)

  useEffect(() => {
    api
      .get('/daily-challenge')
      .then((r) => setDaily(r.data))
      .catch(() => setDaily(null))
      .finally(() => setDailyLoading(false))

    api
      .get('/api/problems/summary')
      .then((r) => {
        const d = r.data?.difficultyCounts || {}
        setTotals({
          total: r.data?.total || 0,
          Easy: d.Easy || 0,
          Medium: d.Medium || 0,
          Hard: d.Hard || 0,
        })
      })
      .catch(() => {})

    if (token) {
      Promise.all([api.get('/user/stats'), api.get('/api/submissions/me')])
        .then(([statsRes, subsRes]) => {
          setStats(statsRes.data)
          setRecentSubs(subsRes.data || [])
        })
        .catch((err) => console.error('Dashboard data fetch error:', err))
        .finally(() => setLoading(false))

      // Load saved mistake patterns (empty until /ai/mistakes has been run)
      setMistakesLoading(true)
      api.get('/user/mistakes')
        .then((r) => setMistakes(r.data?.patterns || []))
        .catch(() => setMistakes([]))
        .finally(() => setMistakesLoading(false))
    } else {
      setLoading(false)
    }
  }, [token])

  // Trigger AI analysis of submission history, then refresh saved patterns
  const analyzeMistakes = async () => {
    if (analyzing) return
    setAnalyzing(true)
    setMistakesError(null)
    try {
      const res = await api.post('/ai/mistakes', {})
      if (res.data?.unavailable) {
        setMistakesError(res.data.error || 'AI analysis unavailable right now.')
      }
      const fresh = await api.get('/user/mistakes')
      setMistakes(fresh.data?.patterns || [])
    } catch (err) {
      setMistakesError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Could not analyze mistakes. Try again shortly.'
      )
    } finally {
      setAnalyzing(false)
    }
  }

  useEffect(() => {
    const tick = () => {
      const now = new Date()
      const midnight = new Date()
      midnight.setHours(24, 0, 0, 0)
      const diff = midnight - now
      const h = Math.floor(diff / 3600000)
      const m = Math.floor((diff % 3600000) / 60000)
      const s = Math.floor((diff % 60000) / 1000)
      setTimeLeft(`${h}h ${m}m ${s}s`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const statCards = [
    { label: 'Total Solved', value: stats.solved, max: totals.total, sub: totals.total ? `of ${totals.total} problems` : 'completed challenges', color: 'text-nq-accent-text', bar: 'bg-cyan-700 dark:bg-[#22D3EE]', icon: Zap },
    { label: 'Easy Solved', value: stats.easyCount, max: totals.Easy, sub: totals.Easy ? `of ${totals.Easy} easy` : 'foundations', color: 'text-emerald-700 dark:text-emerald-400', bar: 'bg-emerald-600 dark:bg-emerald-400', icon: CheckCircle2 },
    { label: 'Medium Solved', value: stats.mediumCount, max: totals.Medium, sub: totals.Medium ? `of ${totals.Medium} medium` : 'interview core', color: 'text-amber-800 dark:text-amber-400', bar: 'bg-amber-600 dark:bg-amber-400', icon: Layers },
    { label: 'Hard Solved', value: stats.hardCount, max: totals.Hard, sub: totals.Hard ? `of ${totals.Hard} hard` : 'advanced', color: 'text-rose-700 dark:text-rose-400', bar: 'bg-rose-600 dark:bg-rose-400', icon: Trophy },
  ]

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* User Profile Banner */}
        <div className="p-6 sm:p-7 rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none mb-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-cyan-700 text-white dark:bg-[#22D3EE] dark:text-[#0B1017] flex items-center justify-center font-extrabold text-2xl shrink-0">
              {user?.username?.[0]?.toUpperCase() || 'C'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold">{user?.username || 'Developer'}</h1>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-nq-surface text-nq-accent-text font-semibold border border-nq-border inline-flex items-center gap-1">
                  {user?.role === 'admin' ? <Crown className="w-3 h-3 text-amber-700 dark:text-amber-400" aria-hidden="true" /> : <Sparkles className="w-3 h-3" aria-hidden="true" />}
                  <span>{user?.role === 'admin' ? 'Admin' : 'Member'}</span>
                </span>
              </div>
              <p className="text-xs mt-1.5 flex flex-wrap items-center gap-3 text-nq-muted">
                <span>{user?.email}</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-800 dark:text-amber-400 font-bold inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{stats.streak} Day Active Streak</span>
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              to="/problems"
              className="px-4 py-2.5 text-xs font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] dark:hover:bg-[#38BDF8] rounded-lg inline-flex items-center gap-1.5"
            >
              <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Solve Problem</span>
            </Link>
            <Link
              to="/learning"
              className="px-4 py-2.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 dark:border-nq-border dark:bg-nq-surface dark:text-nq-text dark:hover:border-nq-border-strong inline-flex items-center gap-1.5"
            >
              <Brain className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" aria-hidden="true" />
              <span>Learning Hub</span>
            </Link>
            <Link
              to="/interview"
              className="px-4 py-2.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 dark:border-nq-border dark:bg-nq-surface dark:text-nq-text dark:hover:border-nq-border-strong inline-flex items-center gap-1.5"
            >
              <Mic className="w-3.5 h-3.5 text-nq-accent-text" aria-hidden="true" />
              <span>AI Mock Interview</span>
            </Link>
          </div>
        </div>

        {/* Stats 4-Card Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
          {statCards.map((s) => {
            const IconComp = s.icon
            const pct = s.max > 0 ? Math.min(100, Math.round((s.value / s.max) * 100)) : 0
            return (
              <div key={s.label} className="p-5 rounded-2xl border border-nq-border bg-nq-card">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-nq-muted font-semibold">{s.label}</span>
                  <IconComp className={`w-4 h-4 ${s.color}`} aria-hidden="true" />
                </div>
                <div className={`text-3xl font-extrabold font-mono ${s.color} mb-1`}>
                  {loading ? '—' : s.value}
                </div>
                <span className="text-[11px] text-nq-subtle block mb-3">{s.sub}</span>
                <div className="w-full h-1.5 rounded-full overflow-hidden bg-nq-surface">
                  <div className={`h-full ${s.bar} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>

        {/* Daily Challenge & Badges */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-7">
          <div className="lg:col-span-7 p-6 rounded-2xl border border-nq-border bg-nq-card flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-nq-surface text-nq-accent-text border border-nq-border inline-flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Problem of the Day</span>
                </span>
                <span className="text-xs font-mono text-nq-muted inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-nq-accent-text" aria-hidden="true" />
                  <span>Resets in: <strong className="text-nq-accent-text">{timeLeft}</strong></span>
                </span>
              </div>

              {dailyLoading ? (
                <div className="animate-pulse space-y-2 py-4">
                  <div className="h-6 bg-nq-surface rounded w-1/2" />
                  <div className="h-4 bg-nq-surface rounded w-full" />
                </div>
              ) : daily ? (
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 mb-2">
                    <h2 className="text-xl font-extrabold">{daily.title}</h2>
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded border ${diffStyle[daily.difficulty] || diffStyle.Easy}`}>
                      {daily.difficulty}
                    </span>
                  </div>
                  <p className="text-xs text-nq-muted mb-5">
                    Source: {daily.source || 'LeetCode'} · Complexity Target: <span className="font-mono">{daily.timeComplexity || 'O(n)'}</span>
                  </p>
                </div>
              ) : (
                <p className="text-nq-muted text-sm py-4">Daily challenge active in problem list.</p>
              )}
            </div>

            {daily && (
              <div className="flex items-center gap-3 pt-4 border-t border-nq-border">
                <Link
                  to={`/problems/${daily._id}`}
                  className="px-4 py-2.5 text-xs font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] dark:hover:bg-[#38BDF8] rounded-lg inline-flex items-center gap-1.5"
                >
                  <span>Solve Today&apos;s Challenge</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link to="/problems" className="text-xs font-semibold text-nq-muted hover:text-nq-accent-text">
                  View all problems
                </Link>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 p-6 rounded-2xl border border-nq-border bg-nq-card flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                  <span>Unlocked Badges</span>
                </h2>
                <Link to="/badges" className="text-xs font-bold text-nq-accent-text hover:underline inline-flex items-center gap-1">
                  <span>View All ({stats.badges?.length || 0})</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </Link>
              </div>

              {stats.badges?.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 mb-4">
                  {stats.badges.slice(0, 4).map((b) => (
                    <div
                      key={b.id}
                      className="p-3 rounded-xl border border-nq-border bg-nq-surface flex items-center gap-2.5"
                    >
                      <span className="w-8 h-8 rounded-lg bg-nq-card border border-nq-border flex items-center justify-center text-nq-accent-text shrink-0">
                        <BadgeGlyph id={b.id} className="w-4 h-4" />
                      </span>
                      <div className="overflow-hidden">
                        <p className="text-xs font-bold truncate">{b.name}</p>
                        <span className="text-[10px] text-nq-muted block truncate">{b.description}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <Trophy className="w-9 h-9 mx-auto text-nq-subtle mb-2" aria-hidden="true" />
                  <p className="text-xs text-nq-muted font-semibold">No badges unlocked yet.</p>
                  <p className="text-[11px] text-nq-subtle mt-1">Solve your first problem to earn &ldquo;First Blood&rdquo;.</p>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-nq-border flex justify-between items-center text-xs text-nq-muted">
              <span className="flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-nq-accent-text" aria-hidden="true" />
                <span>Saved Bookmarks: <strong className="text-nq-text font-mono">{stats.bookmarks}</strong></span>
              </span>
              <Link to="/analytics" className="text-nq-accent-text font-semibold hover:underline inline-flex items-center gap-1">
                <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Analytics Report</span>
              </Link>
            </div>
          </div>
        </div>

        {/* AI Mistake Memory */}
        <div className="p-6 rounded-2xl border border-nq-border bg-nq-card mb-7">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Brain className="w-4 h-4 text-rose-700 dark:text-rose-400" aria-hidden="true" />
              <span>Recurring Mistake Patterns</span>
            </h2>
            <button
              onClick={analyzeMistakes}
              disabled={analyzing}
              className="px-3.5 py-2 text-[11px] font-bold rounded-lg bg-rose-50 border border-rose-200 text-rose-800 hover:bg-rose-100 dark:bg-rose-500/15 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/25 transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              {analyzing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{mistakes.length > 0 ? 'Re-analyze History' : 'Analyze My Mistakes'}</span>
            </button>
          </div>

          {mistakesLoading ? (
            <div className="animate-pulse space-y-3">
              <div className="h-16 bg-nq-surface rounded-xl" />
              <div className="h-16 bg-nq-surface rounded-xl" />
            </div>
          ) : mistakesError ? (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-900/20 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{mistakesError}</span>
            </div>
          ) : mistakes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {mistakes.slice(0, 3).map((m) => (
                <div key={m._id || m.pattern} className="p-4 rounded-xl border border-slate-200 bg-nq-surface dark:border-nq-border flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-rose-800 dark:text-rose-300 leading-snug">{m.pattern}</p>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-500/15 dark:border-rose-500/30 dark:text-rose-300 shrink-0">
                      ×{m.count}
                    </span>
                  </div>
                  <p className="text-[11px] text-nq-muted leading-relaxed line-clamp-4">
                    {m.aiInsight || 'No insight recorded for this pattern yet.'}
                  </p>
                  {m.problems?.length > 0 && (
                    <div className="mt-auto pt-2 flex flex-wrap gap-1.5">
                      {m.problems.slice(0, 3).map((pr, i) => (
                        <Link
                          key={i}
                          to="/problems"
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-md border border-nq-border bg-nq-card text-nq-muted hover:text-nq-accent-text hover:border-nq-accent-text/40 truncate max-w-[140px]"
                          title={pr.title}
                        >
                          {pr.title || 'Problem'}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Brain className="w-9 h-9 mx-auto text-nq-subtle mb-2" aria-hidden="true" />
              <p className="text-xs text-nq-muted font-semibold">No mistake patterns detected yet.</p>
              <p className="text-[11px] text-nq-subtle mt-1">
                {recentSubs.length >= 3
                  ? 'Click "Analyze My Mistakes" to scan your submission history with AI.'
                  : 'Submit at least 3 solutions (accepted or not) to unlock pattern analysis.'}
              </p>
            </div>
          )}
        </div>

        {/* Recent Submissions */}
        <div className="p-6 rounded-2xl border border-nq-border bg-nq-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Code2 className="w-4 h-4 text-nq-accent-text" aria-hidden="true" />
              <span>Recent Submissions</span>
            </h2>
            <span className="text-xs text-nq-muted font-mono">{recentSubs.length} recorded</span>
          </div>

          {recentSubs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-nq-border text-nq-muted">
                    <th scope="col" className="pb-3 font-semibold">Problem</th>
                    <th scope="col" className="pb-3 font-semibold">Status</th>
                    <th scope="col" className="pb-3 font-semibold">Language</th>
                    <th scope="col" className="pb-3 font-semibold">Runtime</th>
                    <th scope="col" className="pb-3 font-semibold">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-nq-border">
                  {recentSubs.map((sub, i) => (
                    <tr key={sub._id || i} className="hover:bg-nq-card-hover transition-colors">
                      <td className="py-3 font-bold">
                        <Link to={`/problems/${sub.problemId?._id || sub.problemId}`} className="hover:text-nq-accent-text">
                          {sub.problemId?.title || sub.problemTitle || 'DSA Problem'}
                        </Link>
                      </td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded font-semibold text-[11px] border ${statusColor[sub.status] || 'text-slate-400 bg-slate-400/10 border-slate-400/30'}`}>
                          {sub.status || 'Unknown'}
                        </span>
                      </td>
                      <td className="py-3 text-nq-muted font-mono">{sub.language || 'JavaScript'}</td>
                      <td className="py-3 text-nq-accent-text font-mono">{sub.runtime || '—'}</td>
                      <td className="py-3 text-nq-subtle">{new Date(sub.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-10">
              <p className="text-nq-muted text-xs">No recent submissions yet. Start solving problems to record your history.</p>
              <Link
                to="/problems"
                className="mt-3 inline-block px-4 py-2 text-xs font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] rounded-lg dark:hover:bg-[#38BDF8]"
              >
                Go to Practice Hub
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
