import { useState, useEffect } from 'react'
import { Trophy, Flame, Code2, Crown, Medal, Award, AlertCircle } from 'lucide-react'
import api from '../api'
import { useAuth } from '../context/AuthContext'

const podiumBadgeStyle = [
  'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-400/15 dark:text-amber-400 dark:border-amber-400/40',
  'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-400/15 dark:text-slate-300 dark:border-slate-400/40',
  'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-400/15 dark:text-orange-400 dark:border-orange-400/40',
]

function RankMedal({ rank }) {
  if (rank === 1) return <Crown className="w-5 h-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
  if (rank === 2) return <Medal className="w-5 h-5 text-slate-600 dark:text-slate-300" aria-hidden="true" />
  return <Award className="w-5 h-5 text-orange-700 dark:text-orange-400" aria-hidden="true" />
}

export default function Leaderboard() {
  const { user } = useAuth()
  const [leaders, setLeaders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    api
      .get('/api/leaderboard')
      .then((res) => setLeaders(res.data || []))
      .catch(() => setError('Failed to load leaderboard'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-nq-card border border-nq-border text-nq-accent-text mb-4">
            <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Global Rankings</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2">
            NexQode Leaderboard
          </h1>
          <p className="text-sm text-nq-muted">
            Top coders ranked by problems solved, streaks, and consistency.
          </p>
        </div>

        {/* Top 3 Podium */}
        {!loading && !error && leaders.length >= 3 && (
          <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-10 items-end">
            {[leaders[1], leaders[0], leaders[2]].map((leader, podiumIdx) => {
              const rank = podiumIdx === 0 ? 2 : podiumIdx === 1 ? 1 : 3
              const heights = ['h-24', 'h-32', 'h-20']
              const isCurrentUser = leader?.username === user?.username
              return (
                <div key={leader?._id || rank} className="flex flex-col items-center gap-2">
                  <div
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center ${
                      podiumBadgeStyle[rank - 1]
                    } ${isCurrentUser ? 'ring-2 ring-[#22D3EE]' : ''}`}
                  >
                    <RankMedal rank={rank} />
                  </div>
                  <p className="text-xs font-bold text-center truncate w-full px-1">
                    {leader?.username || `Coder #${rank}`}
                    {isCurrentUser && <span className="text-nq-accent-text ml-1">(You)</span>}
                  </p>
                  <div
                    className={`w-full ${heights[podiumIdx]} rounded-t-xl flex flex-col items-center justify-center border border-nq-border bg-nq-card`}
                  >
                    <span className="text-lg font-extrabold font-mono text-nq-text">{leader?.solved ?? 0}</span>
                    <span className="text-[10px] font-semibold text-nq-muted">solved</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Full Table */}
        <div className="rounded-2xl border border-nq-border bg-nq-card overflow-hidden">
          <div className="grid grid-cols-12 px-5 py-3 text-xs font-bold uppercase tracking-wider border-b border-nq-border bg-nq-surface text-nq-muted">
            <div className="col-span-2 sm:col-span-1">Rank</div>
            <div className="col-span-5 sm:col-span-6">Developer</div>
            <div className="col-span-3 text-center">Solved</div>
            <div className="col-span-2 text-center">Streak</div>
          </div>

          {loading && (
            <div className="p-6 space-y-3" aria-busy="true">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-12 rounded-xl animate-pulse bg-nq-surface" />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="p-12 text-center">
              <AlertCircle className="w-10 h-10 mx-auto text-rose-700 dark:text-rose-400 mb-3" aria-hidden="true" />
              <p className="text-sm text-nq-muted">{error}</p>
            </div>
          )}

          {!loading && !error && leaders.length === 0 && (
            <div className="p-12 text-center">
              <Code2 className="w-10 h-10 mx-auto text-nq-muted mb-3" aria-hidden="true" />
              <h2 className="text-base font-bold mb-1">No rankings yet</h2>
              <p className="text-xs text-nq-muted">
                Start solving problems to claim your spot on the leaderboard.
              </p>
            </div>
          )}

          {!loading &&
            !error &&
            leaders.map((leader, idx) => {
              const isCurrentUser = leader?.username === user?.username
              const rankNum = leader.rank || idx + 1
              return (
                <div
                  key={(leader.username || 'coder') + idx}
                  className={`grid grid-cols-12 px-5 py-3.5 items-center border-b border-nq-border last:border-b-0 transition-colors ${
                    isCurrentUser ? 'bg-[#22D3EE]/10' : 'hover:bg-nq-card-hover'
                  }`}
                >
                  <div className="col-span-2 sm:col-span-1 flex items-center">
                    {rankNum <= 3 ? (
                      <RankMedal rank={rankNum} />
                    ) : (
                      <span className="text-sm font-mono font-bold text-nq-muted">#{rankNum}</span>
                    )}
                  </div>

                  <div className="col-span-5 sm:col-span-6 flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-nq-surface border border-nq-border flex items-center justify-center font-bold text-xs text-nq-accent-text shrink-0">
                      {leader.username?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div className="min-w-0">
                      <p className={`text-sm font-bold truncate ${isCurrentUser ? 'text-nq-accent-text' : 'text-nq-text'}`}>
                        {leader.username || 'Anonymous'}
                        {isCurrentUser && (
                          <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-[#22D3EE]/15 text-nq-accent-text font-semibold">
                            You
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-nq-subtle">NexQode Member</p>
                    </div>
                  </div>

                  <div className="col-span-3 text-center">
                    <span className="text-sm font-mono font-bold text-emerald-700 dark:text-emerald-400">{leader.solved ?? 0}</span>
                  </div>

                  <div className="col-span-2 flex items-center justify-center gap-1">
                    <Flame
                      className={`w-3.5 h-3.5 ${leader.streak > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-nq-subtle'}`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-mono font-bold text-nq-text">{leader.streak ?? 0}d</span>
                  </div>
                </div>
              )
            })}
        </div>
      </div>
    </div>
  )
}
