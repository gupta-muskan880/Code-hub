import { useState, useEffect } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import {
  Award,
  Trophy,
  Sparkles,
  Lock,
  CheckCircle2,
  ShieldCheck,
  Flame,
  Zap,
  Rocket,
  Bookmark,
  Target,
  Crown,
  Calendar,
} from 'lucide-react'

const BADGE_ICON_MAP = {
  first_solve: Zap,
  easy_5: Flame,
  easy_20: Rocket,
  medium_5: Sparkles,
  medium_20: Zap,
  hard_1: Trophy,
  hard_10: Crown,
  streak_3: Flame,
  streak_7: Calendar,
  streak_30: Trophy,
  bookmark_10: Bookmark,
  total_50: Target,
  total_100: Award,
}

export function BadgeGlyph({ id, className = 'w-6 h-6' }) {
  const IconComp = BADGE_ICON_MAP[id] || Award
  return <IconComp className={className} aria-hidden="true" />
}

export default function Badges() {
  const [data, setData] = useState({ badges: [], allBadges: [] })
  const [loading, setLoading] = useState(true)
  const { token } = useAuth()

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }
    api
      .get('/user/badges')
      .then((r) => setData(r.data))
      .catch((err) => console.error('Badges fetch error:', err))
      .finally(() => setLoading(false))
  }, [token])

  const earned = data.badges.map((b) => b.id)
  const totalCount = data.allBadges?.length || 13
  const earnedCount = data.badges?.length || 0
  const progressPct = totalCount ? Math.round((earnedCount / totalCount) * 100) : 0

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-nq-card border border-nq-border text-nq-accent-text mb-3">
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Milestones &amp; Recognition</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Badges &amp; Achievements
            </h1>
            <p className="text-sm mt-1 max-w-xl text-nq-muted">
              Earn milestone trophies as you solve problems, build streaks, and master DSA patterns.
            </p>
          </div>

          <div className="px-5 py-3 rounded-xl border border-nq-border bg-nq-card flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-nq-surface border border-nq-border flex items-center justify-center text-nq-accent-text">
              <Award className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs text-nq-muted font-medium">Unlocked</div>
              <div className="text-lg font-extrabold font-mono">
                {earnedCount} <span className="text-xs text-nq-subtle font-normal">/ {totalCount}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Card */}
        <div className="p-6 rounded-2xl border border-nq-border bg-nq-card mb-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-nq-accent-text" aria-hidden="true" />
              <span className="font-bold">Overall Milestone Mastery</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-nq-muted">
                {earnedCount} of {totalCount} Badges Acquired
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-cyan-50 text-cyan-800 border border-cyan-200 dark:bg-[#22D3EE]/10 dark:text-nq-accent-text dark:border-[#22D3EE]/30">
                {progressPct}%
              </span>
            </div>
          </div>

          <div className="h-3 rounded-full overflow-hidden bg-nq-surface">
            <div
              className="h-full bg-cyan-700 dark:bg-[#22D3EE] rounded-full transition-all duration-700"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Loading Skeletons */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" aria-busy="true">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="p-6 rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none animate-pulse h-44" />
            ))}
          </div>
        )}

        {/* Earned Badges */}
        {!loading && earnedCount > 0 && (
          <div className="mb-10">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <span>Earned Badges</span>
              <span className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
                {earnedCount}
              </span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {data.badges.map((b) => (
                <div
                  key={b.id}
                  className="p-5 rounded-2xl border border-cyan-300 bg-nq-card shadow-sm dark:border-[#22D3EE]/40 dark:shadow-none flex flex-col items-center text-center"
                >
                  <div className="w-12 h-12 rounded-xl bg-cyan-50 border border-cyan-200 dark:bg-[#22D3EE]/10 dark:border-[#22D3EE]/30 flex items-center justify-center text-nq-accent-text mb-3">
                    <BadgeGlyph id={b.id} className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-sm text-nq-text mb-1">{b.name}</h3>
                  <p className="text-xs text-nq-muted line-clamp-2">{b.description}</p>
                  <div className="mt-4 pt-3 w-full border-t border-nq-border flex items-center justify-center gap-1.5 text-[11px] font-medium text-nq-accent-text">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Unlocked {new Date(b.earnedAt || Date.now()).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Locked Badges */}
        {!loading && (
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2 text-nq-muted mb-4">
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Available to Unlock</span>
              <span className="text-xs px-2 py-0.5 rounded-full font-mono font-bold border border-nq-border bg-nq-card text-nq-muted">
                {totalCount - earnedCount}
              </span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {(data.allBadges || [])
                .filter((b) => !earned.includes(b.id))
                .map((b) => (
                  <div
                    key={b.id}
                    className="p-5 rounded-2xl border border-nq-border bg-nq-card/70 flex flex-col items-center text-center"
                  >
                    <div className="w-12 h-12 rounded-xl bg-nq-surface border border-nq-border flex items-center justify-center text-nq-subtle mb-3">
                      <BadgeGlyph id={b.id} className="w-6 h-6" />
                    </div>
                    <h3 className="font-bold text-sm text-nq-text mb-1">{b.name}</h3>
                    <p className="text-xs text-nq-muted line-clamp-2">{b.description}</p>
                    <div className="mt-4 pt-3 w-full border-t border-nq-border flex items-center justify-center gap-1.5 text-[11px] font-medium text-nq-subtle">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      <span>Locked</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
