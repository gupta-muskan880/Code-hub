import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import { Trophy, ArrowLeft } from 'lucide-react'

const API = 'http://localhost:5000'

const RANK_MEDAL = { 1: '🥇', 2: '🥈', 3: '🥉' }
const RANK_COLOR = { 1: 'text-yellow-400', 2: 'text-slate-300', 3: 'text-orange-400' }

export default function ContestLeaderboard() {
  const { id } = useParams()
  const { user, token } = useAuth()

  const [contest, setContest] = useState(null)
  const [leaderboard, setLeaderboard] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const authHeader = token ? { headers: { Authorization: `Bearer ${token}` } } : {}

  useEffect(() => {
    setLoading(true)
    setError(null)

    Promise.all([
      axios.get(`${API}/api/contests/${id}`, authHeader),
      axios.get(`${API}/api/contests/${id}/leaderboard`, authHeader),
    ])
      .then(([contestRes, lbRes]) => {
        setContest(contestRes.data)
        setLeaderboard(Array.isArray(lbRes.data) ? lbRes.data : [])
      })
      .catch(err => {
        setError(err.response?.data?.message || 'Failed to load leaderboard')
      })
      .finally(() => setLoading(false))
  }, [id, token])

  return (
    <div className="pt-14 min-h-screen" style={{ backgroundColor: '#090D14' }}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">

        {/* Back link + title */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-8">
          <Link
            to="/contests"
            className="inline-flex items-center gap-1.5 text-sm text-nx-muted hover:text-nx-text transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Contests
          </Link>
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-400" />
            <h1 className="font-display font-bold text-xl text-nx-text">
              {contest ? contest.title : 'Leaderboard'}
            </h1>
          </div>
        </div>

        {/* Error state */}
        {error && (
          <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-6">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-nx-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-nx-border" style={{ background: '#111827' }}>
                <th className="text-left px-4 py-3 text-xs font-semibold text-nx-muted uppercase tracking-wide w-16">Rank</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-nx-muted uppercase tracking-wide">Username</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-nx-muted uppercase tracking-wide">Score</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-nx-muted uppercase tracking-wide">Solved</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-nx-muted uppercase tracking-wide hidden md:table-cell">Time</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <>
                  {[...Array(5)].map((_, i) => (
                    <tr key={i} className="border-b border-nx-border/50">
                      <td className="px-4 py-3"><div className="animate-pulse h-4 w-6 bg-nx-border/50 rounded" /></td>
                      <td className="px-4 py-3"><div className="animate-pulse h-4 w-28 bg-nx-border/50 rounded" /></td>
                      <td className="px-4 py-3"><div className="animate-pulse h-4 w-10 bg-nx-border/50 rounded" /></td>
                      <td className="px-4 py-3"><div className="animate-pulse h-4 w-8 bg-nx-border/50 rounded" /></td>
                      <td className="px-4 py-3 hidden md:table-cell"><div className="animate-pulse h-4 w-16 bg-nx-border/50 rounded" /></td>
                    </tr>
                  ))}
                </>
              )}

              {!loading && leaderboard.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-nx-muted text-sm">
                    No submissions yet.
                  </td>
                </tr>
              )}

              {!loading && leaderboard.map((entry, i) => {
                const rank = i + 1
                const isCurrentUser = user && entry.username === user.username
                const rankColor = RANK_COLOR[rank] || 'text-nx-text'
                const medal = RANK_MEDAL[rank] || ''

                return (
                  <tr
                    key={entry.userId || i}
                    className={`border-b border-nx-border/50 last:border-0 transition-colors ${
                      isCurrentUser
                        ? 'bg-nx-cyan/5 ring-1 ring-nx-cyan/30'
                        : 'hover:bg-white/5'
                    }`}
                  >
                    <td className={`px-4 py-3 font-mono font-semibold text-sm ${rankColor}`}>
                      {medal} {rank}
                    </td>
                    <td className={`px-4 py-3 font-medium ${isCurrentUser ? 'text-nx-cyan' : 'text-nx-text'}`}>
                      {entry.username}
                      {isCurrentUser && (
                        <span className="ml-2 text-[10px] text-nx-cyan bg-nx-cyan/10 border border-nx-cyan/20 px-1.5 py-0.5 rounded-full">you</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-nx-text font-semibold">
                      {entry.score ?? 0}
                    </td>
                    <td className="px-4 py-3 text-nx-muted">
                      {entry.solved ?? 0}
                    </td>
                    <td className="px-4 py-3 text-nx-muted font-mono text-xs hidden md:table-cell">
                      {entry.finishTime
                        ? new Date(entry.finishTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  )
}
