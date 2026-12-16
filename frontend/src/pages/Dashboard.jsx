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
} from 'lucide-react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import { BadgeGlyph } from './Badges'

const diffStyle = {
  Easy: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  Medium: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  Hard: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
}

const statusColor = {
  Accepted: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  'Wrong Answer': 'text-rose-400 bg-rose-500/10 border-rose-500/30',
  'Time Limit Exceeded': 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  'Runtime Error': 'text-purple-400 bg-purple-500/10 border-purple-500/30',
}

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
    } else {
      setLoading(false)
    }
  }, [token])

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
    { label: 'Total Solved', value: stats.solved, max: totals.total, sub: totals.total ? `of ${totals.total} problems` : 'completed challenges', color: 'text-nq-accent-text', bar: 'bg-[#22D3EE]', icon: Zap },
    { label: 'Easy Solved', value: stats.easyCount, max: totals.Easy, sub: totals.Easy ? `of ${totals.Easy} easy` : 'foundations', color: 'text-emerald-400', bar: 'bg-emerald-400', icon: CheckCircle2 },
    { label: 'Medium Solved', value: stats.mediumCount, max: totals.Medium, sub: totals.Medium ? `of ${totals.Medium} medium` : 'interview core', color: 'text-amber-400', bar: 'bg-amber-400', icon: Layers },
    { label: 'Hard Solved', value: stats.hardCount, max: totals.Hard, sub: totals.Hard ? `of ${totals.Hard} hard` : 'advanced', color: 'text-rose-400', bar: 'bg-rose-400', icon: Trophy },
  ]

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* User Profile Banner */}
        <div className="p-6 sm:p-7 rounded-2xl border border-nq-border bg-nq-card mb-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-[#22D3EE] text-[#0B1017] flex items-center justify-center font-extrabold text-2xl shrink-0">
              {user?.username?.[0]?.toUpperCase() || 'C'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold">{user?.username || 'Developer'}</h1>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-nq-surface text-nq-accent-text font-semibold border border-nq-border inline-flex items-center gap-1">
                  {user?.role === 'admin' ? <Crown className="w-3 h-3 text-amber-400" aria-hidden="true" /> : <Sparkles className="w-3 h-3" aria-hidden="true" />}
                  <span>{user?.role === 'admin' ? 'Admin' : 'Member'}</span>
                </span>
              </div>
              <p className="text-xs mt-1.5 flex flex-wrap items-center gap-3 text-nq-muted">
                <span>{user?.email}</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-400 font-bold inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{stats.streak} Day Active Streak</span>
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              to="/problems"
              className="px-4 py-2.5 text-xs font-bold bg-[#22D3EE] text-[#0B1017] hover:bg-[#38BDF8] rounded-lg inline-flex items-center gap-1.5"
            >
              <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Solve Problem</span>
            </Link>
            <Link
              to="/interview"
              className="px-4 py-2.5 text-xs font-semibold rounded-lg border border-nq-border bg-nq-surface text-nq-text hover:border-nq-border-strong inline-flex items-center gap-1.5"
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
                  className="px-4 py-2.5 text-xs font-bold bg-[#22D3EE] text-[#0B1017] hover:bg-[#38BDF8] rounded-lg inline-flex items-center gap-1.5"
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
                  <Award className="w-4 h-4 text-amber-400" aria-hidden="true" />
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
                        <span className={`px-2 py-0.5 rounded font-semibold text-[11px] border ${statusColor[sub.status] || statusColor.Accepted}`}>
                          {sub.status || 'Accepted'}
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
                className="mt-3 inline-block px-4 py-2 text-xs font-bold bg-[#22D3EE] text-[#0B1017] rounded-lg hover:bg-[#38BDF8]"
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
