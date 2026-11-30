import { useState, useEffect } from 'react'
import { Trophy, Flame, Code2, Sparkles, Crown, Medal } from 'lucide-react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const rankStyle = [
  'from-amber-400 to-yellow-500 shadow-amber-500/30',   // 1st
  'from-slate-400 to-slate-300 shadow-slate-400/20',    // 2nd
  'from-orange-500 to-amber-600 shadow-orange-500/20',  // 3rd
]

const rankIcon = ['🥇', '🥈', '🥉']

export default function Leaderboard() {
  const { dark } = useTheme()
  const { user } = useAuth()
  const [leaders, setLeaders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get('/api/leaderboard')
      .then(res => setLeaders(res.data || []))
      .catch(() => setError('Failed to load leaderboard'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className={`pt-16 min-h-screen transition-colors duration-200 ${
      dark ? 'bg-[#090d16] text-slate-100' : 'bg-[#f8fafc] text-slate-900'
    }`}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">

        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 mb-4">
            <Trophy className="w-3.5 h-3.5" />
            <span>Global Rankings</span>
          </div>
          <h1 className="text-4xl font-black tracking-tight mb-2">
            NexQode{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500">
              Leaderboard
            </span>
          </h1>
          <p className={`text-sm ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
            Top coders ranked by problems solved, streaks, and consistency.
          </p>
        </div>

        {/* Top 3 Podium */}
        {!loading && leaders.length >= 3 && (
          <div className="grid grid-cols-3 gap-4 mb-10">
            {[leaders[1], leaders[0], leaders[2]].map((leader, podiumIdx) => {
              const rank = podiumIdx === 0 ? 2 : podiumIdx === 1 ? 1 : 3
              const heights = ['h-24', 'h-32', 'h-20']
              const isCurrentUser = leader?.username === user?.username
              return (
                <div key={leader?._id || rank} className="flex flex-col items-center gap-2">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-tr ${rankStyle[rank - 1]} flex items-center justify-center text-2xl shadow-lg ${isCurrentUser ? 'ring-2 ring-cyan-400' : ''}`}>
                    {rankIcon[rank - 1]}
                  </div>
                  <p className="text-xs font-bold text-center truncate w-full px-2">
                    {leader?.username || `Coder #${rank}`}
                    {isCurrentUser && <span className="text-cyan-400 ml-1">(You)</span>}
                  </p>
                  <div className={`w-full ${heights[podiumIdx]} rounded-t-2xl flex flex-col items-center justify-center border ${
                    dark
                      ? `bg-gradient-to-b from-slate-800 to-slate-900 border-slate-700`
                      : 'bg-white border-slate-200'
                  }`}>
                    <span className="text-lg font-black">{leader?.solved ?? 0}</span>
                    <span className={`text-[10px] font-semibold ${dark ? 'text-slate-400' : 'text-slate-500'}`}>solved</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Full Table */}
        <div className={`rounded-3xl border overflow-hidden shadow-lg ${
          dark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          {/* Table Header */}
          <div className={`grid grid-cols-12 px-5 py-3 text-xs font-bold uppercase tracking-wider border-b ${
            dark ? 'border-slate-800 text-slate-400 bg-slate-900/60' : 'border-slate-100 text-slate-500 bg-slate-50'
          }`}>
            <div className="col-span-1">Rank</div>
            <div className="col-span-5">Developer</div>
            <div className="col-span-3 text-center">Problems Solved</div>
            <div className="col-span-3 text-center">Streak</div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="p-8 space-y-3">
              {[...Array(8)].map((_, i) => (
                <div key={i} className={`h-12 rounded-xl animate-pulse ${dark ? 'bg-slate-800' : 'bg-slate-100'}`} />
              ))}
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="p-12 text-center">
              <Trophy className="w-12 h-12 mx-auto text-slate-500 mb-3" />
              <p className={`text-sm ${dark ? 'text-slate-400' : 'text-slate-600'}`}>{error}</p>
            </div>
          )}

          {/* Empty */}
          {!loading && !error && leaders.length === 0 && (
            <div className="p-12 text-center">
              <Code2 className="w-12 h-12 mx-auto text-slate-500 mb-3" />
              <h3 className="text-base font-bold mb-1">No rankings yet</h3>
              <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
                Start solving problems to claim your spot on the leaderboard!
              </p>
            </div>
          )}

          {/* Rows */}
          {!loading && !error && leaders.map((leader, idx) => {
            const isCurrentUser = leader?.username === user?.username
            const isTop3 = idx < 3
            return (
              <div
                key={leader.username + idx}
                className={`grid grid-cols-12 px-5 py-4 items-center border-b transition-colors last:border-b-0 ${
                  isCurrentUser
                    ? dark
                      ? 'bg-cyan-500/5 border-cyan-500/20'
                      : 'bg-cyan-50 border-cyan-100'
                    : dark
                      ? 'border-slate-800/60 hover:bg-slate-800/40'
                      : 'border-slate-100 hover:bg-slate-50'
                }`}
              >
                {/* Rank */}
                <div className="col-span-1">
                  {isTop3 ? (
                    <span className="text-lg">{rankIcon[idx]}</span>
                  ) : (
                    <span className={`text-sm font-bold ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                      #{leader.rank || idx + 1}
                    </span>
                  )}
                </div>

                {/* Developer */}
                <div className="col-span-5 flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm text-white shadow-sm flex-shrink-0 ${
                    isTop3
                      ? `bg-gradient-to-tr ${rankStyle[idx]}`
                      : 'bg-gradient-to-tr from-cyan-500 to-blue-600'
                  }`}>
                    {leader.username?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div>
                    <p className={`text-sm font-bold leading-tight ${isCurrentUser ? 'text-cyan-400' : ''}`}>
                      {leader.username || 'Anonymous'}
                      {isCurrentUser && (
                        <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                          dark ? 'bg-cyan-500/20 text-cyan-400' : 'bg-cyan-100 text-cyan-600'
                        }`}>
                          You
                        </span>
                      )}
                    </p>
                    <p className={`text-[10px] ${dark ? 'text-slate-500' : 'text-slate-400'}`}>
                      {leader.badges?.length > 0 ? `${leader.badges.length} badge${leader.badges.length !== 1 ? 's' : ''}` : 'NexQode Member'}
                    </p>
                  </div>
                </div>

                {/* Solved */}
                <div className="col-span-3 text-center">
                  <span className="text-base font-black text-emerald-400">{leader.solved ?? 0}</span>
                  <span className={`block text-[10px] font-semibold ${dark ? 'text-slate-500' : 'text-slate-400'}`}>problems</span>
                </div>

                {/* Streak */}
                <div className="col-span-3 flex items-center justify-center gap-1.5">
                  <Flame className={`w-4 h-4 ${leader.streak > 0 ? 'text-orange-400' : 'text-slate-600'}`} />
                  <span className={`text-sm font-bold ${leader.streak > 0 ? 'text-orange-400' : (dark ? 'text-slate-500' : 'text-slate-400')}`}>
                    {leader.streak ?? 0}
                  </span>
                  <span className={`text-[10px] ${dark ? 'text-slate-500' : 'text-slate-400'}`}>days</span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Footer note */}
        <p className={`text-center text-xs mt-6 ${dark ? 'text-slate-500' : 'text-slate-400'}`}>
          Rankings update in real-time based on accepted submissions and daily streaks.
        </p>
      </div>
    </div>
  )
}
