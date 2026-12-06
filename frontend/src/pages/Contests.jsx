import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import { Trophy, Zap, AlertCircle } from 'lucide-react'

const API = 'http://localhost:5000'

function formatCountdown(ms) {
  if (ms <= 0) return 'LIVE'
  const totalSecs = Math.floor(ms / 1000)
  const days = Math.floor(totalSecs / 86400)
  const hrs = Math.floor((totalSecs % 86400) / 3600)
  const mins = Math.floor((totalSecs % 3600) / 60)
  const secs = totalSecs % 60
  const hh = String(hrs).padStart(2, '0')
  const mm = String(mins).padStart(2, '0')
  const ss = String(secs).padStart(2, '0')
  if (days > 0) return `${days}d ${hh}:${mm}:${ss}`
  return `${hh}:${mm}:${ss}`
}

export default function Contests() {
  const { user, token } = useAuth()
  const navigate = useNavigate()

  const [upcomingContest, setUpcomingContest] = useState(null)
  const [pastContests, setPastContests] = useState([])
  const [loadingUpcoming, setLoadingUpcoming] = useState(true)
  const [loadingPast, setLoadingPast] = useState(true)
  const [error, setError] = useState(null)
  const [registering, setRegistering] = useState(false)
  const [registered, setRegistered] = useState(false)
  const [countdown, setCountdown] = useState(null)

  const authHeader = token ? { headers: { Authorization: `Bearer ${token}` } } : {}

  function fetchData() {
    setLoadingUpcoming(true)
    setLoadingPast(true)
    setError(null)

    axios
      .get(`${API}/api/contests/upcoming`)
      .then(res => {
        const contest = res.data
        setUpcomingContest(contest)
        if (contest && user && Array.isArray(contest.registrations)) {
          setRegistered(contest.registrations.some(r =>
            (r._id || r) === user.id || r.toString?.() === user.id
          ))
        }
      })
      .catch(() => {})
      .finally(() => setLoadingUpcoming(false))

    axios
      .get(`${API}/api/contests?status=ended`)
      .then(res => setPastContests(Array.isArray(res.data) ? res.data : []))
      .catch(() => setPastContests([]))
      .finally(() => setLoadingPast(false))
  }

  useEffect(() => {
    fetchData()
  }, [user, token])

  // Countdown timer
  useEffect(() => {
    if (!upcomingContest?.startTime) return
    const tick = () => {
      const diff = new Date(upcomingContest.startTime).getTime() - Date.now()
      setCountdown(diff)
    }
    tick()
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [upcomingContest])

  async function handleRegister() {
    if (!user || !token) { navigate('/login'); return }
    if (!upcomingContest) return
    setRegistering(true)
    try {
      await axios.post(
        `${API}/api/contests/${upcomingContest._id}/register`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setRegistered(true)
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed')
    } finally {
      setRegistering(false)
    }
  }

  const isLive = upcomingContest?.status === 'live' || (countdown !== null && countdown <= 0)

  return (
    <div className="pt-14 min-h-screen" style={{ backgroundColor: '#090D14' }}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6">

        {/* Hero */}
        <div className="pt-10 pb-6 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-nx-cyan bg-nx-cyan/10 border border-nx-cyan/20 px-3 py-1 rounded-full mb-4">
            <Trophy className="w-3 h-3" />
            Weekly Contests
          </div>
          <h1 className="font-display font-bold text-4xl text-nx-text mb-2">Compete &amp; Rank Up</h1>
          <p className="text-nx-muted text-sm max-w-sm mx-auto">
            Solve timed problems, earn points, and climb the leaderboard every Sunday.
          </p>
        </div>

        {/* Error banner */}
        {error && (
          <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-xl mb-6">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {/* Featured / Upcoming Contest */}
        {loadingUpcoming ? (
          <div className="animate-pulse bg-nx-card border border-nx-border rounded-2xl p-6 max-w-2xl mx-auto mb-10 h-48" />
        ) : upcomingContest ? (
          <div className="bg-nx-card border border-nx-border rounded-2xl p-6 max-w-2xl mx-auto mb-10">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                {isLive ? (
                  <span className="flex items-center gap-1.5 text-xs font-bold text-green-400 bg-green-400/10 border border-green-400/20 px-2 py-0.5 rounded-full">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                    LIVE
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-xs font-bold text-nx-cyan bg-nx-cyan/10 border border-nx-cyan/20 px-2 py-0.5 rounded-full">
                    <Zap className="w-3 h-3" />
                    UPCOMING
                  </span>
                )}
              </div>
              <span className="text-xs text-nx-muted">
                {upcomingContest.problems?.length ?? 0} problems
              </span>
            </div>

            <h2 className="font-display font-bold text-xl text-nx-text mb-1">
              {upcomingContest.title}
            </h2>
            {upcomingContest.description && (
              <p className="text-nx-muted text-sm mb-4">{upcomingContest.description}</p>
            )}

            {/* Countdown */}
            {!isLive && countdown !== null && (
              <div className="mb-4">
                <p className="text-xs text-nx-muted mb-1">Starts in</p>
                <span
                  className={`font-mono text-3xl font-bold ${
                    countdown < 300000 ? 'text-red-400' : 'text-nx-text'
                  }`}
                >
                  {formatCountdown(countdown)}
                </span>
              </div>
            )}

            <div className="flex items-center gap-3 mt-4">
              {isLive ? (
                <Link
                  to={`/contests/${upcomingContest._id}`}
                  className="px-5 py-2 rounded-xl text-sm font-semibold text-nx-bg transition-opacity hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #22D3EE, #38bdf8)' }}
                >
                  Enter Contest
                </Link>
              ) : registered ? (
                <span className="px-5 py-2 rounded-xl text-sm font-semibold text-green-400 border border-green-400/30 bg-green-400/5">
                  ✓ Registered
                </span>
              ) : (
                <button
                  onClick={handleRegister}
                  disabled={registering}
                  className="px-5 py-2 rounded-xl text-sm font-semibold text-nx-bg transition-opacity hover:opacity-90 disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg, #22D3EE, #38bdf8)' }}
                >
                  {registering ? 'Registering…' : 'Register Now'}
                </button>
              )}
              <Link
                to={`/contests/${upcomingContest._id}/leaderboard`}
                className="px-4 py-2 rounded-xl text-sm font-medium text-nx-muted border border-nx-border hover:text-nx-text hover:border-nx-cyan/40 transition-colors"
              >
                Leaderboard
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-nx-card border border-nx-border rounded-2xl p-8 max-w-2xl mx-auto mb-10 text-center">
            <Trophy className="w-10 h-10 text-nx-border mx-auto mb-3" />
            <p className="text-nx-text font-semibold mb-1">No upcoming contest</p>
            <p className="text-nx-muted text-sm">Check back soon — contests run every Sunday.</p>
          </div>
        )}

        {/* Past Contests */}
        <div className="mb-12">
          <h2 className="font-display font-semibold text-lg text-nx-text mb-4">Past Contests</h2>

          {loadingPast ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse bg-nx-card border border-nx-border rounded-xl h-12" />
              ))}
            </div>
          ) : pastContests.length === 0 ? (
            <p className="text-nx-muted text-sm">No past contests yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-nx-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-nx-border" style={{ background: '#111827' }}>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-nx-muted uppercase tracking-wide">Contest</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-nx-muted uppercase tracking-wide hidden sm:table-cell">Date</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-nx-muted uppercase tracking-wide hidden md:table-cell">Problems</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-nx-muted uppercase tracking-wide">Participants</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-nx-muted uppercase tracking-wide"></th>
                  </tr>
                </thead>
                <tbody>
                  {pastContests.map((c, i) => (
                    <tr
                      key={c._id}
                      className="border-b border-nx-border/50 last:border-0 hover:bg-white/5 transition-colors"
                      style={{ background: i % 2 === 0 ? 'transparent' : 'rgba(17,24,39,0.4)' }}
                    >
                      <td className="px-4 py-3 text-nx-text font-medium">{c.title}</td>
                      <td className="px-4 py-3 text-nx-muted hidden sm:table-cell">
                        {c.startTime ? new Date(c.startTime).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-4 py-3 text-nx-muted hidden md:table-cell">
                        {c.problems?.length ?? 0}
                      </td>
                      <td className="px-4 py-3 text-nx-muted">
                        {c.registrations?.length ?? 0}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/contests/${c._id}/leaderboard`}
                          className="text-xs text-nx-cyan hover:underline"
                        >
                          Results
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
