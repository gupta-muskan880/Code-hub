import { useState, useEffect } from 'react'
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import {
  TrendingUp,
  Target,
  Flame,
  Trophy,
  PieChart as PieIcon,
  Code2,
  Zap,
  Crown,
  AlertCircle,
} from 'lucide-react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const CustomTooltip = ({ active, payload, label, dark }) => {
  if (active && payload?.length) {
    return (
      <div
        className={`p-3 rounded-xl border text-xs shadow-xl ${
          dark ? 'bg-[#111923] border-[#263342] text-[#F8FAFC]' : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <p className="font-bold mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color || '#22D3EE' }} className="font-semibold flex items-center justify-between gap-4">
            <span>{p.name}:</span>
            <span className="font-mono">{p.value}</span>
          </p>
        ))}
      </div>
    )
  }
  return null
}

export default function Analytics() {
  const { user, token } = useAuth()
  const { dark } = useTheme()

  const [analytics, setAnalytics] = useState(null)
  const [leaderboard, setLeaderboard] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    Promise.all([api.get('/api/analytics'), api.get('/api/leaderboard')])
      .then(([analyticsRes, leaderRes]) => {
        setAnalytics(analyticsRes.data)
        setLeaderboard(leaderRes.data || [])
      })
      .catch((err) => {
        console.error('Analytics fetch error:', err)
        setError('Unable to load analytics data.')
      })
      .finally(() => setLoading(false))
  }, [token])

  const difficultyData = [
    { name: 'Easy', value: analytics?.easyCount || 0, fill: '#10b981' },
    { name: 'Medium', value: analytics?.mediumCount || 0, fill: '#f59e0b' },
    { name: 'Hard', value: analytics?.hardCount || 0, fill: '#f43f5e' },
  ]

  const dailyData = analytics?.dailyActivity?.length > 0 ? analytics.dailyActivity : []
  const langData = analytics?.languageBreakdown?.length > 0 ? analytics.languageBreakdown : []
  const hasSolvedAny = (analytics?.totalSolved || 0) > 0

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-wider text-nq-accent-text mb-1.5">
            Telemetry &amp; Skill Index
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Coding Analytics &amp; Ranks
          </h1>
          <p className="text-sm mt-1 text-nq-muted">
            Track your problem-solving velocity, language distribution, and global standings.
          </p>
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:border-nq-border dark:bg-nq-card p-6 mb-7 flex items-center gap-3 text-sm text-rose-800 dark:text-rose-400">
            <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* KPI Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
          {[
            { label: 'Total Solved', value: loading ? '—' : analytics?.totalSolved || 0, sub: 'problems completed', color: 'text-nq-accent-text', icon: Zap },
            { label: 'Acceptance Rate', value: loading ? '—' : analytics?.accuracyRate || '—', sub: 'reported rate', color: 'text-emerald-700 dark:text-emerald-400', icon: Target },
            { label: 'Active Streak', value: loading ? '—' : `${analytics?.streak ?? 0} Days`, sub: 'consecutive days', color: 'text-amber-800 dark:text-amber-400', icon: Flame },
            { label: 'Leaderboard Rank', value: loading ? '—' : analytics?.leaderboardRank ? `#${analytics.leaderboardRank}` : '—', sub: 'global standing', color: 'text-purple-700 dark:text-purple-400', icon: Crown },
          ].map((k) => {
            const IconComp = k.icon
            return (
              <div key={k.label} className="p-5 rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-nq-muted font-semibold">{k.label}</span>
                  <IconComp className={`w-4 h-4 ${k.color}`} aria-hidden="true" />
                </div>
                <div className={`text-3xl font-extrabold font-mono ${k.color} mb-1`}>{k.value}</div>
                <span className="text-[11px] text-nq-subtle">{k.sub}</span>
              </div>
            )
          })}
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-7">
          <div className="lg:col-span-8 p-6 rounded-2xl border border-nq-border bg-nq-card">
            <h2 className="text-base font-bold mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-nq-accent-text" aria-hidden="true" />
              <span>Problem Solving Velocity</span>
            </h2>
            {dailyData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyData}>
                    <defs>
                      <linearGradient id="colorSolved" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#263342' : '#e2e8f0'} />
                    <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip dark={dark} />} />
                    <Area type="monotone" dataKey="solved" stroke="#22D3EE" strokeWidth={2.5} fill="url(#colorSolved)" name="Solved" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-xs text-nq-muted border border-dashed border-nq-border rounded-xl">
                Submit solutions to generate your daily activity curve.
              </div>
            )}
          </div>

          <div className="lg:col-span-4 p-6 rounded-2xl border border-nq-border bg-nq-card flex flex-col justify-between">
            <div>
              <h2 className="text-base font-bold mb-4 flex items-center gap-2">
                <PieIcon className="w-4 h-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                <span>Difficulty Ratio</span>
              </h2>
              {hasSolvedAny ? (
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={difficultyData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={72} paddingAngle={4}>
                        {difficultyData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip dark={dark} />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-48 flex items-center justify-center text-xs text-nq-muted border border-dashed border-nq-border rounded-xl">
                  No solved problems yet.
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-4 border-t border-nq-border text-center">
              <div>
                <span className="text-[11px] text-emerald-800 dark:text-emerald-400 font-bold block">Easy</span>
                <span className="text-sm font-extrabold font-mono">{analytics?.easyCount || 0}</span>
              </div>
              <div>
                <span className="text-[11px] text-amber-800 dark:text-amber-400 font-bold block">Medium</span>
                <span className="text-sm font-extrabold font-mono">{analytics?.mediumCount || 0}</span>
              </div>
              <div>
                <span className="text-[11px] text-rose-800 dark:text-rose-400 font-bold block">Hard</span>
                <span className="text-sm font-extrabold font-mono">{analytics?.hardCount || 0}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 p-6 rounded-2xl border border-nq-border bg-nq-card">
            <h2 className="text-base font-bold mb-4 flex items-center gap-2">
              <Code2 className="w-4 h-4 text-nq-accent-text" aria-hidden="true" />
              <span>Language Distribution</span>
            </h2>
            {langData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={langData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#263342' : '#e2e8f0'} />
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip dark={dark} />} />
                    <Bar dataKey="value" fill="#22D3EE" radius={[6, 6, 0, 0]} name="Submissions" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-xs text-nq-muted border border-dashed border-nq-border rounded-xl">
                No language submissions recorded yet.
              </div>
            )}
          </div>

          <div className="lg:col-span-7 p-6 rounded-2xl border border-nq-border bg-nq-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <span>Global Leaderboard</span>
              </h2>
              <span className="text-xs text-nq-accent-text font-semibold">Top Coders</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-nq-border text-nq-muted">
                    <th scope="col" className="pb-3 font-semibold w-16">Rank</th>
                    <th scope="col" className="pb-3 font-semibold">Engineer</th>
                    <th scope="col" className="pb-3 font-semibold text-center">Solved</th>
                    <th scope="col" className="pb-3 font-semibold text-right">Streak</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-nq-border">
                  {leaderboard.map((coder) => (
                    <tr key={coder.rank} className="hover:bg-nq-card-hover transition-colors">
                      <td className="py-3 font-mono font-bold text-nq-muted">#{coder.rank}</td>
                      <td className="py-3 font-bold flex items-center gap-2">
                        <span className="w-7 h-7 rounded-md bg-nq-surface border border-nq-border flex items-center justify-center text-nq-accent-text font-bold text-xs">
                          {coder.username?.[0]?.toUpperCase() || '?'}
                        </span>
                        <span>{coder.username}</span>
                        {coder.username === user?.username && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#22D3EE]/15 text-nq-accent-text font-bold">
                            You
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-center text-nq-accent-text font-bold font-mono">{coder.solved}</td>
                      <td className="py-3 text-right text-amber-800 dark:text-amber-400 font-bold font-mono">
                        <span className="inline-flex items-center gap-1 justify-end">
                          <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{coder.streak}d</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
