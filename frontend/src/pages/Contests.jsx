import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import {
  Trophy, Zap, AlertCircle, Users, Clock, Code2,
  Star, Shield, ChevronDown, ChevronUp, CheckCircle2,
  BookOpen, Award, TrendingUp, Calendar
} from 'lucide-react'

const API = 'http://localhost:5000'

// ─── CONSTANTS (easy to wire to API later) ──────────────────────────────────

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: Calendar,
    title: 'Register in Advance',
    desc: 'Lock your spot before Sunday\'s countdown ends. Registration is free and open to all.',
    color: 'text-nx-cyan',
    bg: 'bg-nx-cyan/10 border-nx-cyan/20',
  },
  {
    step: '02',
    icon: Code2,
    title: 'Solve 4 Problems in 90 Mins',
    desc: 'Ranked by total score first, then finish time. Each wrong submission adds a 5-min penalty.',
    color: 'text-nx-indigo',
    bg: 'bg-nx-indigo/10 border-nx-indigo/20',
  },
  {
    step: '03',
    icon: TrendingUp,
    title: 'Climb Rating & Earn Badges',
    desc: 'Gain ELO rating points, unlock profile tiers, and earn exclusive weekly badges.',
    color: 'text-green-400',
    bg: 'bg-green-400/10 border-green-500/20',
  },
]

const RATING_TIERS = [
  { label: 'Newbie',      range: '0–1199',    color: 'text-nx-muted',   bg: 'bg-gray-500/10 border-gray-500/20',   icon: '🌱' },
  { label: 'Coder',       range: '1200–1499', color: 'text-blue-400',   bg: 'bg-blue-500/10 border-blue-500/20',   icon: '💻' },
  { label: 'Specialist',  range: '1500–1799', color: 'text-nx-cyan',    bg: 'bg-nx-cyan/10 border-nx-cyan/20',     icon: '⚡' },
  { label: 'Knight',      range: '1800–2099', color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20', icon: '🛡️' },
  { label: 'Grandmaster', range: '2100+',     color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20', icon: '👑' },
]

const FAQ = [
  {
    q: 'What languages are supported?',
    a: 'C++, Java, Python, and JavaScript are supported in live contests. All languages are available in Virtual Practice mode.',
  },
  {
    q: 'How is ranking & penalty calculated?',
    a: 'Rankings are determined by total score (highest first). If two users have the same score, the one with less total time wins. Each wrong submission on a solved problem adds a 5-minute penalty to your finish time.',
  },
  {
    q: 'What is the fair-play / AI policy?',
    a: 'During the live 90-minute contest window, use of external AI tools (ChatGPT, Copilot, etc.) or code plagiarism is strictly prohibited and may result in disqualification. AI assistance is fully allowed in Virtual Practice mode.',
  },
]

// MOCK past contest row — wire to real API data when contests complete
// const MOCK_PAST = [
//   { _id: 'mock1', title: 'NexQode Weekly Contest #0', startTime: '2026-12-06T04:30:00Z',
//     problems: [{},{},{},{}], registrations: Array(348), myRank: 12 }
// ]

function formatCountdown(ms) {
  if (ms <= 0) return 'LIVE'
  const totalSecs = Math.floor(ms / 1000)
  const days = Math.floor(totalSecs / 86400)
  const hrs  = Math.floor((totalSecs % 86400) / 3600)
  const mins = Math.floor((totalSecs % 3600) / 60)
  const secs = totalSecs % 60
  if (days > 0) return `${days}d ${String(hrs).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`
  return `${String(hrs).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`
}

function timeAgo(dateStr) {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })
}

// ─── TOAST ───────────────────────────────────────────────────────────────────
function Toast({ msg, show }) {
  if (!show) return null
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-green-500 text-nx-text text-sm font-semibold px-5 py-2.5 rounded-full shadow-xl flex items-center gap-2 animate-bounce">
      <CheckCircle2 className="w-4 h-4" /> {msg}
    </div>
  )
}

// ─── FAQ ACCORDION ITEM ───────────────────────────────────────────────────────
function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border border-nx-border rounded-xl overflow-hidden" style={{ background: 'var(--bg-card)' }}>
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-white/[0.02] transition-colors"
      >
        <span className="text-nx-text font-medium text-sm">{q}</span>
        {open
          ? <ChevronUp   className="w-4 h-4 text-nx-muted flex-shrink-0" />
          : <ChevronDown className="w-4 h-4 text-nx-muted flex-shrink-0" />
        }
      </button>
      {open && (
        <div className="px-5 pb-4 text-nx-muted text-sm leading-relaxed border-t border-nx-border/50">
          <div className="pt-3">{a}</div>
        </div>
      )}
    </div>
  )
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function Contests() {
  const { user, token } = useAuth()
  const navigate = useNavigate()

  const [upcomingContest, setUpcomingContest] = useState(null)
  const [pastContests,    setPastContests]    = useState([])
  const [loadingUpcoming, setLoadingUpcoming] = useState(true)
  const [loadingPast,     setLoadingPast]     = useState(true)
  const [error,           setError]           = useState(null)
  const [registering,     setRegistering]     = useState(false)
  const [registered,      setRegistered]      = useState(false)
  const [countdown,       setCountdown]       = useState(null)
  const [toast,           setToast]           = useState(false)

  const authHeader = token ? { headers: { Authorization: `Bearer ${token}` } } : {}

  // ── fetch ──
  function fetchData() {
    setLoadingUpcoming(true)
    setLoadingPast(true)
    setError(null)

    axios.get(`${API}/api/contests/upcoming`)
      .then(res => {
        const c = res.data
        setUpcomingContest(c)
        if (c && user && Array.isArray(c.registrations)) {
          setRegistered(c.registrations.some(r =>
            r.userId === user.id || r._id === user.id || r === user.id
          ))
        }
      })
      .catch(() => {})
      .finally(() => setLoadingUpcoming(false))

    axios.get(`${API}/api/contests?status=ended`)
      .then(res => setPastContests(Array.isArray(res.data) ? res.data : []))
      .catch(() => setPastContests([]))
      .finally(() => setLoadingPast(false))
  }

  useEffect(() => { fetchData() }, [user, token])

  // ── countdown ──
  useEffect(() => {
    if (!upcomingContest?.startTime) return
    const tick = () => setCountdown(new Date(upcomingContest.startTime).getTime() - Date.now())
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [upcomingContest])

  // ── register ──
  async function handleRegister() {
    if (!user || !token) { navigate('/login'); return }
    if (!upcomingContest) return
    setRegistering(true)
    try {
      await axios.post(
        `${API}/api/contests/${upcomingContest._id}/register`, {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setRegistered(true)
      setToast(true)
      setTimeout(() => setToast(false), 3000)
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed')
    } finally {
      setRegistering(false)
    }
  }

  const isLive = upcomingContest?.status === 'live' || (countdown !== null && countdown <= 0)
  const registrationCount = upcomingContest?.registrations?.length ?? 0

  // difficulty breakdown from problems array
  const easyCount   = upcomingContest?.problems?.filter(p => p.difficulty === 'Easy').length   ?? 1
  const mediumCount = upcomingContest?.problems?.filter(p => p.difficulty === 'Medium').length ?? 2
  const hardCount   = upcomingContest?.problems?.filter(p => p.difficulty === 'Hard').length   ?? 1

  return (
    <div className="pt-14 min-h-screen bg-nx-bg" >
      <Toast msg="You're registered! See you Sunday 🎉" show={toast} />

      <div className="max-w-4xl mx-auto px-4 sm:px-6">

        {/* ── HERO ── */}
        <div className="pt-10 pb-8 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-nx-cyan bg-nx-cyan/10 border border-nx-cyan/20 px-3 py-1 rounded-full mb-4">
            <Trophy className="w-3 h-3" /> Weekly Contests
          </div>
          <h1 className="font-display font-bold text-4xl text-nx-text mb-2">
            Compete &amp; Rank Up
          </h1>
          <p className="text-nx-muted text-sm max-w-sm mx-auto">
            Solve timed problems, earn points, and climb the leaderboard every Sunday at 10:00 AM IST.
          </p>
        </div>

        {/* ── ERROR ── */}
        {error && (
          <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-xl mb-6">
            <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
            <button onClick={() => setError(null)} className="ml-auto text-red-400/60 hover:text-red-400">✕</button>
          </div>
        )}

        {/* ── UPCOMING CONTEST CARD ── */}
        {loadingUpcoming ? (
          <div className="animate-pulse bg-nx-card border border-nx-border rounded-2xl p-6 max-w-2xl mx-auto mb-6 h-56" />
        ) : upcomingContest ? (
          <div className="border border-nx-border rounded-2xl max-w-2xl mx-auto mb-6 overflow-hidden"
            style={{ background: 'linear-gradient(135deg, rgba(17,24,39,1) 0%, rgba(17,24,39,0.95) 100%)' }}>

            {/* card header */}
            <div className="flex items-center justify-between px-6 pt-5 pb-3">
              <div className="flex items-center gap-2">
                {isLive ? (
                  <span className="flex items-center gap-1.5 text-xs font-bold text-green-400 bg-green-400/10 border border-green-400/20 px-2.5 py-1 rounded-full">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" /> LIVE
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-xs font-bold text-nx-cyan bg-nx-cyan/10 border border-nx-cyan/20 px-2.5 py-1 rounded-full">
                    <Zap className="w-3 h-3" /> UPCOMING
                  </span>
                )}
                <span className="text-xs text-nx-muted">
                  <Clock className="w-3 h-3 inline mr-1" />
                  {upcomingContest.duration ?? 90} mins
                </span>
              </div>
              {/* Live registration counter */}
              <span className="flex items-center gap-1.5 text-xs font-semibold text-nx-muted bg-nx-border/40 border border-nx-border px-2.5 py-1 rounded-full">
                <Users className="w-3 h-3" />
                {registrationCount > 0 ? `${registrationCount.toLocaleString()}+` : '—'} registered
              </span>
            </div>

            {/* title */}
            <div className="px-6 pb-3">
              <h2 className="font-display font-bold text-xl text-white mb-1">
                {upcomingContest.title}
              </h2>
              {upcomingContest.description && (
                <p className="text-nx-muted text-sm">{upcomingContest.description}</p>
              )}
            </div>

            {/* ── metadata row ── */}
            <div className="px-6 pb-4 flex flex-wrap gap-2">
              {/* difficulty breakdown */}
              <span className="inline-flex items-center gap-1 text-xs px-3 py-1 rounded-full border border-nx-border bg-nx-border/20">
                <span className="text-green-400 font-semibold">{easyCount} Easy</span>
                <span className="text-nx-border">•</span>
                <span className="text-yellow-400 font-semibold">{mediumCount} Medium</span>
                <span className="text-nx-border">•</span>
                <span className="text-red-400 font-semibold">{hardCount} Hard</span>
              </span>
              {/* scoring */}
              <span className="inline-flex items-center gap-1 text-xs text-nx-muted px-3 py-1 rounded-full border border-nx-border bg-nx-border/20">
                <Star className="w-3 h-3 text-yellow-400" />
                +100 to +300 pts · <span className="text-red-400">−5m wrong penalty</span>
              </span>
            </div>

            {/* countdown */}
            {!isLive && countdown !== null && (
              <div className="px-6 pb-4">
                <p className="text-xs text-slate-400 mb-1">Starts in</p>
                <span className={`font-mono text-3xl font-bold tracking-widest tabular-nums ${
                  countdown < 300000 ? 'text-red-400' : 'text-white'
                }`}>
                  {formatCountdown(countdown)}
                </span>
                <p className="text-xs text-slate-400 mt-1">
                  {timeAgo(upcomingContest.startTime)} · 10:00 AM IST
                </p>
              </div>
            )}

            {/* action buttons */}
            <div className="px-6 pb-6 flex items-center gap-3 flex-wrap">
              {isLive ? (
                <Link to={`/contests/${upcomingContest._id}/solve`}
                  className="px-6 py-2.5 rounded-xl text-sm font-semibold text-nx-bg transition-opacity hover:opacity-90 animate-pulse"
                  style={{ background: 'linear-gradient(135deg, #22D3EE, #38bdf8)' }}>
                  Enter Contest →
                </Link>
              ) : registered ? (
                <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-green-400 border border-green-400/30 bg-green-400/5">
                  <CheckCircle2 className="w-4 h-4" /> Registered ✓
                </span>
              ) : (
                <button onClick={handleRegister} disabled={registering}
                  className="px-6 py-2.5 rounded-xl text-sm font-semibold text-nx-bg transition-opacity hover:opacity-90 disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg, #22D3EE, #38bdf8)' }}>
                  {registering ? 'Registering…' : 'Register Now'}
                </button>
              )}
              <Link to={`/contests/${upcomingContest._id}/leaderboard`}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-nx-muted border border-nx-border hover:text-nx-text hover:border-nx-cyan/40 transition-colors">
                Leaderboard
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-nx-card border border-nx-border rounded-2xl p-8 max-w-2xl mx-auto mb-6 text-center">
            <Trophy className="w-10 h-10 text-nx-border mx-auto mb-3" />
            <p className="text-nx-text font-semibold mb-1">No upcoming contest</p>
            <p className="text-nx-muted text-sm">Check back soon — contests run every Sunday at 10:00 AM IST.</p>
          </div>
        )}

        {/* ── HOW IT WORKS ── */}
        <div className="max-w-2xl mx-auto mb-10">
          <h2 className="font-display font-semibold text-sm text-nx-muted uppercase tracking-widest mb-4 text-center">
            How Weekly Contests Work
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {HOW_IT_WORKS.map(item => {
              const Icon = item.icon
              return (
                <div key={item.step}
                  className="border border-nx-border rounded-2xl p-5 text-center hover:border-nx-cyan/30 transition-colors"
                  style={{ background: 'var(--bg-card)' }}>
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center mx-auto mb-3 ${item.bg}`}>
                    <Icon className={`w-5 h-5 ${item.color}`} />
                  </div>
                  <div className="text-xs font-bold text-nx-muted mb-1">Step {item.step}</div>
                  <h3 className="font-display font-semibold text-nx-text text-sm mb-2">{item.title}</h3>
                  <p className="text-nx-muted text-xs leading-relaxed">{item.desc}</p>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── RATING TIERS ── */}
        <div className="max-w-2xl mx-auto mb-10">
          <div className="border border-nx-border rounded-2xl p-6" style={{ background: 'var(--bg-card)' }}>
            <div className="flex items-center gap-2 mb-4">
              <Award className="w-4 h-4 text-nx-cyan" />
              <h2 className="font-display font-semibold text-nx-text">Rating Tiers &amp; Rewards</h2>
            </div>

            {/* tier pills */}
            <div className="flex flex-wrap gap-2 mb-5">
              {RATING_TIERS.map(tier => (
                <span key={tier.label}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border ${tier.bg} ${tier.color}`}>
                  <span>{tier.icon}</span>
                  <span>{tier.label}</span>
                  <span className="opacity-60 font-normal">{tier.range}</span>
                </span>
              ))}
            </div>

            {/* perks */}
            <div className="border-t border-nx-border/50 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-start gap-2.5">
                <span className="text-yellow-400 text-lg mt-0.5">⭐</span>
                <div>
                  <p className="text-nx-text text-xs font-semibold">Top 10 Weekly Bonus</p>
                  <p className="text-nx-muted text-xs">+200 XP &amp; exclusive Top Performer badge added to your profile</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="text-purple-400 text-lg mt-0.5">🏅</span>
                <div>
                  <p className="text-nx-text text-xs font-semibold">Tier Promotion Reward</p>
                  <p className="text-nx-muted text-xs">Reaching a new tier unlocks an animated badge on your public profile</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── PAST CONTESTS ── */}
        <div className="max-w-2xl mx-auto mb-10">
          <h2 className="font-display font-semibold text-lg text-nx-text mb-4">Past Contests</h2>

          {loadingPast ? (
            <div className="space-y-3">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="animate-pulse bg-nx-card border border-nx-border rounded-xl h-14" />
              ))}
            </div>
          ) : pastContests.length === 0 ? (
            /* Styled empty state */
            <div className="border border-nx-border rounded-2xl p-8 text-center" style={{ background: 'var(--bg-card)' }}>
              <div className="w-14 h-14 rounded-2xl bg-nx-cyan/10 border border-nx-cyan/20 flex items-center justify-center mx-auto mb-4">
                <Trophy className="w-7 h-7 text-nx-cyan" />
              </div>
              <h3 className="font-display font-semibold text-nx-text mb-2">Contest #1 is Our Inaugural Round!</h3>
              <p className="text-nx-muted text-sm max-w-xs mx-auto leading-relaxed">
                Once completed, past contests will appear here for{' '}
                <span className="text-nx-cyan font-medium">Virtual Practice</span> anytime — solve at your own pace.
              </p>

              {/* ── MOCK past contest row (commented — wire to API when ready) ──
              <div className="mt-6 overflow-x-auto rounded-xl border border-nx-border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-nx-border bg-nx-card">
                      <th className="text-left px-4 py-3 text-xs text-nx-muted uppercase">Contest</th>
                      <th className="text-left px-4 py-3 text-xs text-nx-muted uppercase hidden sm:table-cell">Date</th>
                      <th className="text-left px-4 py-3 text-xs text-nx-muted uppercase">Problems</th>
                      <th className="text-left px-4 py-3 text-xs text-nx-muted uppercase">Participants</th>
                      <th className="text-left px-4 py-3 text-xs text-nx-muted uppercase">Your Rank</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-nx-border/50 hover:bg-white/5">
                      <td className="px-4 py-3 text-nx-text font-medium">NexQode Weekly Contest #0</td>
                      <td className="px-4 py-3 text-nx-muted hidden sm:table-cell">6 Dec 2026</td>
                      <td className="px-4 py-3 text-nx-muted">4</td>
                      <td className="px-4 py-3 text-nx-muted">348</td>
                      <td className="px-4 py-3 text-nx-cyan font-semibold">#12</td>
                      <td className="px-4 py-3 text-right">
                        <button className="text-xs text-nx-cyan border border-nx-cyan/30 px-3 py-1 rounded-lg hover:bg-nx-cyan/10 transition-colors">
                          Virtual Practice
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              ── end mock ── */}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-nx-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-nx-border" style={{ background: 'var(--bg-card)' }}>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-nx-muted uppercase tracking-wide">Contest</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-nx-muted uppercase tracking-wide hidden sm:table-cell">Date</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-nx-muted uppercase tracking-wide hidden md:table-cell">Problems</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-nx-muted uppercase tracking-wide">Participants</th>
                    <th className="text-right px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {pastContests.map((c, i) => (
                    <tr key={c._id}
                      className="border-b border-nx-border/50 last:border-0 hover:bg-white/5 transition-colors"
                      style={{ background: i % 2 === 0 ? 'transparent' : 'rgba(17,24,39,0.4)' }}>
                      <td className="px-4 py-3 text-nx-text font-medium">{c.title}</td>
                      <td className="px-4 py-3 text-nx-muted hidden sm:table-cell">
                        {c.startTime ? timeAgo(c.startTime) : '—'}
                      </td>
                      <td className="px-4 py-3 text-nx-muted hidden md:table-cell">{c.problems?.length ?? 0}</td>
                      <td className="px-4 py-3 text-nx-muted">{c.registrations?.length ?? 0}</td>
                      <td className="px-4 py-3 text-right flex items-center gap-2 justify-end">
                        <Link to={`/contests/${c._id}/leaderboard`}
                          className="text-xs text-nx-cyan hover:underline">Results</Link>
                        <button className="text-xs text-nx-muted border border-nx-border px-2.5 py-1 rounded-lg hover:text-nx-cyan hover:border-nx-cyan/40 transition-colors">
                          Virtual
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── FAQ ACCORDION ── */}
        <div className="max-w-2xl mx-auto mb-16">
          <div className="flex items-center gap-2 mb-4">
            <BookOpen className="w-4 h-4 text-nx-cyan" />
            <h2 className="font-display font-semibold text-lg text-nx-text">Contest Rules &amp; FAQ</h2>
          </div>
          <div className="space-y-2">
            {FAQ.map(item => <FaqItem key={item.q} q={item.q} a={item.a} />)}
          </div>
        </div>

      </div>
    </div>
  )
}
