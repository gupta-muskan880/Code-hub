import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import {
  Flame, Trophy, Target, TrendingUp, CalendarDays,
  CheckCircle2, XCircle, Clock, ChevronRight, AlertCircle
} from 'lucide-react'

const API = 'http://localhost:5000'

const diffStyle = {
  Easy:   'text-green-400 bg-green-500/10 border-green-500/20',
  Medium: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  Hard:   'text-red-400 bg-red-500/10 border-red-500/20',
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { user, token } = useAuth()

  const [daily, setDaily]           = useState(null)
  const [dailyLoading, setDailyLoading] = useState(true)
  const [timeLeft, setTimeLeft]     = useState('')
  const [realStats, setRealStats]   = useState(null)
  const [recentSubs, setRecentSubs] = useState([])
  const [statsLoading, setStatsLoading] = useState(true)
  const [readiness, setReadiness]       = useState(null)
  const [readinessLoading, setReadinessLoading] = useState(true)

  const authHeader = token ? { Authorization: `Bearer ${token}` } : {}

  useEffect(() => {
    axios.get(`${API}/daily-challenge`)
      .then(r => setDaily(r.data))
      .catch(() => setDaily(null))
      .finally(() => setDailyLoading(false))

    if (token) {
      setStatsLoading(true)
      Promise.all([
        axios.get(`${API}/user/stats`, { headers: authHeader }),
        axios.get(`${API}/api/submissions/me`, { headers: authHeader }),
      ]).then(([statsRes, subsRes]) => {
        setRealStats(statsRes.data)
        setRecentSubs(subsRes.data)
      }).catch(() => {}).finally(() => setStatsLoading(false))

      axios.get(`${API}/api/placement/readiness`, { headers: authHeader })
        .then(r => setReadiness(r.data))
        .catch(() => setReadiness(null))
        .finally(() => setReadinessLoading(false))
    } else {
      setStatsLoading(false)
      setReadinessLoading(false)
    }
  }, [token])

  // Countdown to midnight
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

  const levelStyle = {
    'Beginner':        'text-nx-muted bg-gray-500/10 border-gray-500/20',
    'Learning':        'text-blue-400 bg-blue-500/10 border-blue-500/20',
    'Developing':      'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
    'Interview-Ready': 'text-nx-cyan bg-nx-cyan/10 border-nx-cyan/20',
    'Placement-Ready': 'text-green-400 bg-green-500/10 border-green-500/20',
  }

  const statCards = [
    {
      label: 'Total Solved',
      value: realStats?.solved ?? 0,
      icon: Trophy,
      color: 'text-nx-cyan',
      iconBg: 'bg-nx-cyan/10 border-nx-cyan/20',
    },
    {
      label: 'Easy',
      value: realStats?.easyCount ?? 0,
      icon: Target,
      color: 'text-green-400',
      iconBg: 'bg-green-500/10 border-green-500/20',
    },
    {
      label: 'Medium',
      value: realStats?.mediumCount ?? 0,
      icon: TrendingUp,
      color: 'text-yellow-400',
      iconBg: 'bg-yellow-500/10 border-yellow-500/20',
    },
    {
      label: 'Hard',
      value: realStats?.hardCount ?? 0,
      icon: Flame,
      color: 'text-red-400',
      iconBg: 'bg-red-500/10 border-red-500/20',
    },
  ]

  return (
    <div className="pt-14 min-h-screen bg-nx-bg" >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">

        {/* Header */}
        <div className="flex items-center gap-4 mb-10">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center font-display font-bold text-lg"
            style={{ background: 'linear-gradient(135deg, #22D3EE, #6366F1)', color: '#090D14' }}
          >
            {user?.username?.[0]?.toUpperCase() ?? 'U'}
          </div>
          <div>
            <h1 className="font-display font-bold text-xl text-nx-text">
              {user?.username ?? 'User'}
            </h1>
            <div className="flex items-center gap-3 mt-0.5">
              <span className="flex items-center gap-1 text-sm text-nx-muted">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                {realStats?.streak ?? 0} day streak
              </span>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {statCards.map(s => {
            const Icon = s.icon
            return (
              <div
                key={s.label}
                className="rounded-2xl border border-nx-border p-5"
                style={{ background: 'var(--bg-card)' }}
              >
                <div className={`w-8 h-8 rounded-lg border flex items-center justify-center mb-3 ${s.iconBg}`}>
                  <Icon className={`w-4 h-4 ${s.color}`} />
                </div>
                <p className={`font-display font-bold text-3xl ${s.color}`}>
                  {statsLoading ? '—' : s.value}
                </p>
                <p className="text-nx-muted text-xs mt-1">{s.label}</p>
              </div>
            )
          })}
        </div>

        {/* Placement Readiness */}
        <div className="rounded-2xl border border-nx-border p-6 mb-8" style={{ background: 'var(--bg-card)' }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-nx-text">Placement Readiness</h2>
            {readiness && !readinessLoading && (
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${levelStyle[readiness.readinessLevel] ?? 'text-nx-muted border-nx-border'}`}>
                {readiness.readinessLevel}
              </span>
            )}
          </div>

          {readinessLoading ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-3 bg-nx-border/30 rounded-full w-full" />
              <div className="flex gap-3">
                <div className="h-6 bg-nx-border/30 rounded-full w-24" />
                <div className="h-6 bg-nx-border/30 rounded-full w-24" />
              </div>
              <div className="grid grid-cols-4 gap-3 mt-2">
                {[1,2,3,4,5,6,7,8].map(i => (
                  <div key={i} className="space-y-1">
                    <div className="h-3 bg-nx-border/30 rounded w-3/4" />
                    <div className="h-1.5 bg-nx-border/30 rounded-full w-full" />
                  </div>
                ))}
              </div>
            </div>
          ) : !readiness ? (
            <p className="text-nx-muted text-sm">Connect to track placement readiness</p>
          ) : (
            <div className="space-y-4">
              {/* Overall progress bar */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-nx-muted text-xs">Overall Score</span>
                  <span className="text-nx-text text-xs font-semibold">{readiness.readinessScore}%</span>
                </div>
                <div className="h-2 bg-nx-border/40 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${readiness.readinessScore}%`,
                      background: 'linear-gradient(90deg, #22D3EE, #38bdf8)',
                    }}
                  />
                </div>
              </div>

              {/* Stat chips */}
              <div className="flex flex-wrap gap-2">
                <span className="text-xs px-3 py-1 rounded-full border border-nx-border text-nx-muted">
                  Acceptance <span className="text-nx-text font-semibold ml-1">{readiness.acceptanceRate}%</span>
                </span>
                <span className="text-xs px-3 py-1 rounded-full border border-nx-border text-nx-muted">
                  Consistency <span className="text-nx-text font-semibold ml-1">{readiness.consistencyScore}%</span>
                </span>
              </div>

              {/* Topic coverage */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3">
                {Object.entries(readiness.topicCoverage).map(([topic, count]) => (
                  <div key={topic}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-nx-muted text-xs truncate">{topic}</span>
                      <span className="text-nx-text text-xs font-semibold ml-1">{count}</span>
                    </div>
                    <div className="h-1 bg-nx-border/40 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-nx-cyan/60"
                        style={{ width: `${Math.min(100, count * 5)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* Recent Submissions */}
          <div
            className="md:col-span-2 rounded-2xl border border-nx-border p-6"
            style={{ background: 'var(--bg-card)' }}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display font-semibold text-nx-text">Recent Submissions</h2>
              <Link to="/problems" className="text-xs text-nx-cyan hover:underline flex items-center gap-1">
                All problems <ChevronRight className="w-3 h-3" />
              </Link>
            </div>

            {statsLoading ? (
              <div className="space-y-3">
                {[1,2,3].map(i => (
                  <div key={i} className="h-12 rounded-xl bg-nx-border/30 animate-pulse" />
                ))}
              </div>
            ) : recentSubs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <AlertCircle className="w-8 h-8 text-nx-border mb-3" />
                <p className="text-nx-muted text-sm">No submissions yet</p>
                <p className="text-nx-muted/60 text-xs mt-1">Solve a problem to see your history here</p>
                <Link
                  to="/problems"
                  className="mt-4 text-xs text-nx-cyan hover:underline"
                >
                  Browse problems →
                </Link>
              </div>
            ) : (
              <div className="space-y-1">
                {recentSubs.map((s, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between py-3 border-b border-nx-border/50 last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      {s.status === 'Accepted'
                        ? <CheckCircle2 className="w-4 h-4 text-green-400 flex-shrink-0" />
                        : <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                      }
                      <div>
                        <p className="text-nx-text text-sm font-medium">
                          {s.problemId?.title ?? 'Unknown Problem'}
                        </p>
                        <p className="text-nx-muted text-xs">
                          {s.language} {s.runtime ? `· ${s.runtime}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-xs font-semibold ${
                        s.status === 'Accepted' ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {s.status}
                      </p>
                      <p className="text-nx-muted/60 text-xs">
                        {new Date(s.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right side */}
          <div className="space-y-5">

            {/* Daily Challenge */}
            <div
              className="rounded-2xl border border-nx-border p-5"
              style={{ background: 'var(--bg-card)' }}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-nx-cyan" />
                  <span className="font-display font-semibold text-nx-text text-sm">Daily Challenge</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-nx-muted">
                  <Clock className="w-3 h-3" />
                  {timeLeft}
                </div>
              </div>

              {dailyLoading ? (
                <div className="space-y-2 animate-pulse">
                  <div className="h-4 bg-nx-border/30 rounded w-3/4" />
                  <div className="h-3 bg-nx-border/30 rounded w-1/2" />
                </div>
              ) : daily ? (
                <>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${diffStyle[daily.difficulty]}`}>
                    {daily.difficulty}
                  </span>
                  <h3 className="text-nx-text font-semibold text-sm mt-2 mb-1">{daily.title}</h3>
                  <p className="text-nx-muted text-xs leading-relaxed line-clamp-2 mb-4">
                    {daily.description}
                  </p>
                  <button
                    onClick={() => navigate(`/problems/${daily._id}`)}
                    className="w-full py-2 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90"
                    style={{ background: 'linear-gradient(135deg, #22D3EE, #38bdf8)', color: '#090D14' }}
                  >
                    Solve Now
                  </button>
                </>
              ) : (
                <p className="text-nx-muted text-xs">
                  Could not load — ensure backend is running on port 5000.
                </p>
              )}
            </div>

            {/* Streak card */}
            <div
              className="rounded-2xl border border-nx-border p-5"
              style={{ background: 'var(--bg-card)' }}
            >
              <div className="flex items-center gap-2 mb-3">
                <Flame className="w-4 h-4 text-orange-400" />
                <span className="font-display font-semibold text-nx-text text-sm">Streak</span>
              </div>
              <p className="font-display font-bold text-4xl text-orange-400">
                {statsLoading ? '—' : (realStats?.streak ?? 0)}
              </p>
              <p className="text-nx-muted text-xs mt-1">consecutive days</p>
              {!statsLoading && !realStats && (
                <p className="text-nx-muted/60 text-xs mt-2">
                  Connect to MongoDB to track your streak
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
