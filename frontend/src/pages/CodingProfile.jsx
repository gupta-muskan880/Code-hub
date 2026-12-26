import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { safeExternalUrl } from '../utils/url'
import {
  Code2,
  Trophy,
  Brain,
  Flame,
  Link2,
  Plus,
  RefreshCw,
  Trash2,
  Pencil,
  BarChart3,
  Share2,
  Loader2,
  AlertTriangle,
  Activity,
  User as UserIcon,
  ExternalLink,
  CheckCircle2,
  XCircle,
} from 'lucide-react'

function GithubIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  )
}

const PLATFORM_ICONS = {
  github: GithubIcon,
  codeforces: Trophy,
  leetcode: Code2,
  gfg: Brain,
  hackerrank: Flame,
  codechef: BarChart3,
}
import {
  provenanceLabel,
  provenanceBadgeClass,
  formatStat,
  hasStat,
  aggregateSolvedLabel,
  syncStatusLabel,
  formatSyncTime,
  chunkHeatmapWeeks,
} from '../utils/profileFormat'
import api from '../api'
import { useAuth } from '../context/AuthContext'

function ConnectModal({ platform, onClose, onConnect }) {
  const [handle, setHandle] = useState('')
  const [urlOverride, setUrlOverride] = useState('')
  const [busy, setBusy] = useState(false)
  const Icon = PLATFORM_ICONS[platform.id]

  const connect = async () => {
    if (!handle.trim()) return toast.error('Enter your platform username')
    setBusy(true)
    try {
      await onConnect(platform.id, handle.trim(), urlOverride.trim() || undefined)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={`Connect ${platform.label} profile`}>
      <div className="w-full max-w-md rounded-2xl border border-nq-border bg-nq-card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-nq-accent-soft border border-nq-border flex items-center justify-center text-nq-accent-text">
            <Icon className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-nq-text">Connect {platform.label}</h2>
            <p className="text-[11px] text-nq-muted">
              {platform.apiEnabled ? 'Live statistics sync via the official API' : 'Profile link + manual statistics (no public API)'}
            </p>
          </div>
        </div>

        <label className="block space-y-1.5">
          <span className="text-[11px] font-semibold text-nq-muted">Username / handle</span>
          <input
            autoFocus
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="e.g. octocat"
            className="w-full px-3 py-2 rounded-lg bg-nq-input border border-nq-border text-xs font-mono focus:outline-none focus:border-nq-accent"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-[11px] font-semibold text-nq-muted">Profile URL (optional override)</span>
          <input
            value={urlOverride}
            onChange={(e) => setUrlOverride(e.target.value)}
            placeholder="https://…"
            className="w-full px-3 py-2 rounded-lg bg-nq-input border border-nq-border text-xs font-mono focus:outline-none focus:border-nq-accent"
          />
        </label>

        <div className="flex gap-2 justify-end pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-lg text-xs font-semibold border border-nq-border bg-nq-surface text-nq-muted hover:text-nq-text">
            Cancel
          </button>
          <button
            onClick={connect}
            disabled={busy}
            className="px-4 py-2 rounded-lg text-xs font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] dark:hover:bg-[#38BDF8] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <Plus className="w-3.5 h-3.5" aria-hidden="true" />}
            Connect
          </button>
        </div>
      </div>
    </div>
  )
}

function ManualStatsModal({ connection, onClose, onSave }) {
  const fields = [
    ['solvedTotal', 'Total solved'],
    ['easy', 'Easy solved'],
    ['medium', 'Medium solved'],
    ['hard', 'Hard solved'],
    ['rating', 'Contest rating'],
    ['rank', 'Rank / title'],
  ]
  const [values, setValues] = useState(() => {
    const init = {}
    for (const [key] of fields) init[key] = connection.manualStats?.[key] ?? ''
    return init
  })
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    try {
      const payload = {}
      for (const [key] of fields) {
        const raw = String(values[key]).trim()
        if (raw === '') payload[key] = key === 'rank' ? null : null
        else if (key === 'rank') payload[key] = raw
        else {
          const n = Number(raw)
          if (Number.isNaN(n) || n < 0) return toast.error(`Invalid number for "${key}"`)
          payload[key] = Math.floor(n)
        }
      }
      await onSave(connection.platform, payload)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={`Edit ${connection.platform} manual statistics`}>
      <div className="w-full max-w-md rounded-2xl border border-nq-border bg-nq-card p-6 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-nq-text">Manual statistics — {connection.platform}</h2>
          <p className="text-[11px] text-amber-800 dark:text-amber-400 mt-1">
            These values are user-entered and are displayed with a “Manual entry” badge. Leave a field empty to mark it unavailable.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {fields.map(([key, label]) => (
            <label key={key} className="block space-y-1">
              <span className="text-[11px] font-semibold text-nq-muted">{label}</span>
              <input
                value={values[key]}
                onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-nq-input border border-nq-border text-xs font-mono focus:outline-none focus:border-nq-accent"
                inputMode={key === 'rank' ? 'text' : 'numeric'}
              />
            </label>
          ))}
        </div>
        <div className="flex gap-2 justify-end pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-lg text-xs font-semibold border border-nq-border bg-nq-surface text-nq-muted hover:text-nq-text">Cancel</button>
          <button
            onClick={save}
            disabled={busy}
            className="px-4 py-2 rounded-lg text-xs font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] dark:hover:bg-[#38BDF8] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
            Save statistics
          </button>
        </div>
      </div>
    </div>
  )
}

function Heatmap({ days }) {
  const weeks = useMemo(() => chunkHeatmapWeeks(days), [days])
  const max = useMemo(() => Math.max(1, ...days.map(d => d.count)), [days])
  if (!weeks.length) return <p className="text-xs text-nq-muted">No activity recorded yet.</p>
  const color = (count) => {
    if (!count) return '#111923'
    const level = Math.min(4, Math.ceil((count / max) * 4))
    return ['#0e2a31', '#155e75', '#0e7490', '#22D3EE', '#67E8F9'][level]
  }
  return (
    <div className="overflow-x-auto pb-1" aria-label="Coding activity heatmap (last 365 days)">
      <svg width={weeks.length * 13} height={7 * 13} role="img">
        {weeks.map((week, wi) =>
          week.map((day, di) => (
            <rect
              key={day.date}
              x={wi * 13}
              y={di * 13}
              width={11}
              height={11}
              rx={2.5}
              fill={color(day.count)}
              stroke="#263342"
              strokeWidth={0.5}
            >
              <title>{`${day.date}: ${day.count} submission${day.count === 1 ? '' : 's'} on NexQode`}</title>
            </rect>
          ))
        )}
      </svg>
    </div>
  )
}

export default function CodingProfile() {
  const { user } = useAuth()
  const [catalog, setCatalog] = useState([])
  const [connections, setConnections] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [syncingPlatform, setSyncingPlatform] = useState(null)
  const [connectTarget, setConnectTarget] = useState(null)
  const [manualTarget, setManualTarget] = useState(null)
  const [shareHandle, setShareHandle] = useState('')
  const [shareBusy, setShareBusy] = useState(false)

  const loadData = useCallback(async () => {
    try {
      const [listRes, analyticsRes] = await Promise.all([
        api.get('/api/coding-profiles'),
        api.get('/api/coding-profiles/analytics'),
      ])
      setCatalog(listRes.data?.platforms || [])
      setConnections(listRes.data?.connections || [])
      setAnalytics(analyticsRes.data || null)
      setShareHandle(analyticsRes.data?.consent?.publicHandle || user?.username?.toLowerCase() || '')
      setLoadError(null)
    } catch {
      setLoadError('Could not load your coding profile. Please retry.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => { loadData() }, [loadData])

  const connectPlatform = async (platformId, handle, profileUrl) => {
    try {
      await api.post('/api/coding-profiles', { platform: platformId, handle, ...(profileUrl ? { profileUrl } : {}) })
      toast.success('Profile connected')
      await loadData()
    } catch (err) {
      const status = err.response?.status
      const msg = err.response?.data?.error
      if (status === 409) toast.error(msg || 'This platform is already connected')
      else if (status === 400) toast.error(msg || 'Invalid handle or URL')
      else toast.error('Could not connect the profile')
    }
  }

  const syncConnection = async (platform) => {
    setSyncingPlatform(platform)
    try {
      const res = await api.post(`/api/coding-profiles/${platform}/sync`)
      if (res.data?.status === 'ok') toast.success('Statistics synchronized')
      else if (res.data?.status === 'unsupported') toast.error(res.data?.error || 'Manual platform — edit statistics instead')
      else toast.error(res.data?.error || 'Synchronization failed')
      await loadData()
    } catch {
      toast.error('Synchronization request failed')
    } finally {
      setSyncingPlatform(null)
    }
  }

  const saveManualStats = async (platform, payload) => {
    try {
      await api.patch(`/api/coding-profiles/${platform}`, { manualStats: payload })
      toast.success('Manual statistics saved')
      await loadData()
    } catch {
      toast.error('Could not save manual statistics')
    }
  }

  const disconnect = async (platform) => {
    if (!window.confirm(`Disconnect ${platform}? Its statistics history will be removed.`)) return
    try {
      await api.delete(`/api/coding-profiles/${platform}`)
      toast.success('Profile disconnected')
      await loadData()
    } catch {
      toast.error('Could not disconnect the profile')
    }
  }

  const saveSharing = async (enabled) => {
    setShareBusy(true)
    try {
      await api.patch('/api/coding-profiles/settings', {
        publicProfileEnabled: enabled,
        publicHandle: enabled ? (shareHandle.trim() || user?.username?.toLowerCase()) : null,
      })
      toast.success(enabled ? 'Public profile sharing enabled' : 'Public profile sharing disabled')
      await loadData()
    } catch {
      toast.error('Could not update sharing settings')
    } finally {
      setShareBusy(false)
    }
  }

  const connectionByPlatform = useMemo(() => {
    const map = {}
    for (const c of connections) map[c.platform] = c
    return map
  }, [connections])

  const agg = analytics ? aggregateSolvedLabel(analytics.aggregates) : null

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">

        {/* Header */}
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="nq-section-eyebrow inline-flex items-center gap-1.5">
              <UserIcon className="w-3.5 h-3.5" aria-hidden="true" />
              Career Identity
            </span>
            <h1 className="nq-section-title mb-1">Universal Coding Profile</h1>
            <p className="text-sm text-nq-muted max-w-2xl">
              Connect your competitive programming and development profiles. Live statistics synchronize only through
              authorized APIs; platforms without public APIs store your manually entered statistics with clear provenance.
            </p>
          </div>
          <button
            onClick={loadData}
            className="px-4 py-2.5 rounded-lg text-xs font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] dark:hover:bg-[#38BDF8] inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {[0, 1, 2].map(i => <div key={i} className="nq-skeleton h-28 rounded-2xl" />)}
          </div>
        )}

        {loadError && !loading && (
          <div className="mb-8 flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 p-4 text-xs dark:text-rose-300">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{loadError}</span>
            <button onClick={loadData} className="ml-auto underline underline-offset-2">Retry</button>
          </div>
        )}

        {!loading && !loadError && (
          <>
            {/* Platform grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              {catalog.map((platform) => {
                const Icon = PLATFORM_ICONS[platform.id]
                const conn = connectionByPlatform[platform.id]
                return (
                  <div key={platform.id} className="p-5 rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="w-10 h-10 rounded-xl bg-nq-accent-soft border border-nq-border flex items-center justify-center text-nq-accent-text">
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-sm font-bold">{platform.label}</p>
                          <p className="text-[10px] uppercase tracking-widest font-bold text-nq-subtle">
                            {platform.apiEnabled ? 'Live API sync' : 'Link + manual stats'}
                          </p>
                        </div>
                      </div>
                      {conn ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-400">Connected</span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-50 border border-slate-200 text-slate-700 dark:bg-slate-500/10 dark:border-slate-500/30 dark:text-slate-400">Not connected</span>
                      )}
                    </div>

                    {conn ? (
                      <>
                        {safeExternalUrl(conn.profileUrl) ? (
                          <a href={safeExternalUrl(conn.profileUrl)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-mono text-nq-accent-text hover:underline truncate">
                            <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{conn.handle}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="text-xs font-mono text-nq-muted truncate">{conn.handle}</span>
                        )}
                        <div className="flex flex-wrap gap-2">
                          {platform.apiEnabled && (
                            <button
                              onClick={() => syncConnection(platform.id)}
                              disabled={syncingPlatform === platform.id}
                              className="px-3 py-1.5 rounded-lg text-[11px] font-bold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-nq-border dark:bg-nq-surface dark:text-nq-muted dark:hover:text-nq-text inline-flex items-center gap-1.5 disabled:opacity-50"
                            >
                              {syncingPlatform === platform.id
                                ? <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                                : <RefreshCw className="w-3 h-3" aria-hidden="true" />}
                              <span>Sync</span>
                            </button>
                          )}
                          <button
                            onClick={() => setManualTarget(conn)}
                            className="px-3 py-1.5 rounded-lg text-[11px] font-bold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-nq-border dark:bg-nq-surface dark:text-nq-muted dark:hover:text-nq-text inline-flex items-center gap-1.5"
                          >
                            <Pencil className="w-3 h-3" aria-hidden="true" />
                            <span>{platform.apiEnabled ? 'Edit stats' : 'Edit manual stats'}</span>
                          </button>
                          <button
                            onClick={() => disconnect(platform.id)}
                            className="px-3 py-1.5 rounded-lg text-[11px] font-bold border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20 inline-flex items-center gap-1.5"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            <span>Disconnect</span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <button
                        onClick={() => setConnectTarget(platform)}
                        className="mt-auto px-3 py-2 rounded-lg text-xs font-bold border border-nq-accent-text/40 bg-nq-accent-soft text-nq-accent-text hover:brightness-110 inline-flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Connect {platform.label}</span>
                      </button>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Empty state */}
            {connections.length === 0 && (
              <div className="mb-8 text-center rounded-2xl border border-nq-border bg-nq-card py-12 px-6">
                <UserIcon className="w-10 h-10 mx-auto text-nq-subtle mb-3" aria-hidden="true" />
                <p className="text-sm font-bold">No platforms connected yet</p>
                <p className="text-xs text-nq-muted mt-1">Connect GitHub or Codeforces for live sync, or link LeetCode, GeeksforGeeks, HackerRank and CodeChef with manual statistics.</p>
              </div>
            )}

            {/* Analytics */}
            {analytics && connections.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

                {/* Aggregate + heatmap */}
                <div className="lg:col-span-8 space-y-5">
                  <div className="p-5 rounded-2xl border border-nq-border bg-nq-card">
                    <h2 className="text-sm font-bold mb-3 flex items-center gap-2">
                      <Activity className="w-4 h-4 text-nq-accent-text" aria-hidden="true" />
                      <span>Coding activity (NexQode submissions)</span>
                    </h2>
                    <Heatmap days={analytics.heatmap || []} />
                    <p className="text-[10px] text-nq-subtle mt-2">Heatmap reflects real NexQode submission dates only — no imported or estimated activity.</p>
                  </div>

                  <div className="p-5 rounded-2xl border border-nq-border bg-nq-card">
                    <h2 className="text-sm font-bold mb-4 flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-nq-accent-text" aria-hidden="true" />
                      <span>Platform-wise progress comparison</span>
                    </h2>
                    {agg ? (
                      <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-extrabold text-2xl text-nq-accent-text">{agg.value}</span>
                        <span className="text-nq-muted">problems solved across {agg.reportedPlatforms} reporting platform(s)</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-400 font-semibold">
                          {agg.isUniqueTotal ? 'Unique total' : 'Not deduplicated across platforms'}
                        </span>
                      </div>
                    ) : (
                      <p className="text-xs text-nq-muted mb-4">No solved-count statistics reported yet.</p>
                    )}
                    <div className="space-y-3">
                      {analytics.connections.map((p) => {
                        const solved = p.stats?.solvedTotal
                        const hasNumber = typeof solved === 'number'
                        const maxSolved = Math.max(
                          1,
                          ...analytics.connections.map((x) => (typeof x.stats?.solvedTotal === 'number' ? x.stats.solvedTotal : 0))
                        )
                        return (
                          <div key={p.platform}>
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="font-semibold">{p.label}</span>
                              <span className="font-mono text-nq-muted">{formatStat(solved)}</span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-nq-surface overflow-hidden">
                              <div
                                className="h-full bg-cyan-700 dark:bg-[#22D3EE] rounded-full transition-all duration-500"
                                style={{ width: hasNumber ? `${Math.max(4, (solved / maxSolved) * 100)}%` : '0%' }}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>

                {/* Per-platform stat cards */}
                <div className="lg:col-span-4 space-y-5">
                  {analytics.connections.map((p) => {
                    const provenance = provenanceLabel(p.source)
                    const sync = syncStatusLabel(p.lastSyncStatus)
                    const rows = [
                      ['Solved', formatStat(p.stats?.solvedTotal)],
                      ['Easy', formatStat(p.stats?.easy)],
                      ['Medium', formatStat(p.stats?.medium)],
                      ['Hard', formatStat(p.stats?.hard)],
                      ['Rating', formatStat(p.stats?.rating)],
                      ['Rank', formatStat(p.stats?.rank)],
                      ['Contests', formatStat(p.stats?.contestsCount)],
                      ['Repositories', formatStat(p.stats?.repos)],
                      ['Contributions', formatStat(p.stats?.contributionsLastYear)],
                    ].filter(([label]) =>
                      label === 'Solved' ||
                      hasStat(p.stats, 'easy') || hasStat(p.stats, 'medium') || hasStat(p.stats, 'hard') ||
                      ['Rating', 'Rank', 'Contests', 'Repositories', 'Contributions'].includes(label) === false ? true : true
                    )
                    return (
                      <div key={p.platform} className="p-5 rounded-2xl border border-nq-border bg-nq-card space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold">{p.label}</p>
                            <p className="text-[11px] font-mono text-nq-muted truncate">{p.handle}</p>
                          </div>
                          {provenance && (
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${provenanceBadgeClass(p.source)}`}>
                              {provenance}
                            </span>
                          )}
                        </div>
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                          {rows.map(([label, value]) => (
                            <div key={label} className="flex items-center justify-between gap-2">
                              <dt className="text-nq-muted">{label}</dt>
                              <dd className="font-mono">{value}</dd>
                            </div>
                          ))}
                        </dl>
                        <p className={`text-[11px] font-semibold ${sync.cls}`}>
                          {sync.label} · {formatSyncTime(p.lastSyncAt)}
                        </p>
                        {p.lastSyncError && (
                          <p className="text-[10px] text-rose-700 dark:text-rose-400 flex items-start gap-1">
                            <XCircle className="w-3 h-3 shrink-0 mt-px" aria-hidden="true" />
                            <span>{p.lastSyncError}</span>
                          </p>
                        )}
                      </div>
                    )
                  })}

                  {/* Sharing consent */}
                  <div className="p-5 rounded-2xl border border-nq-border bg-nq-card space-y-3">
                    <h2 className="text-sm font-bold flex items-center gap-2">
                      <Share2 className="w-4 h-4 text-[#8B5CF6]" aria-hidden="true" />
                      Public profile sharing
                    </h2>
                    <p className="text-[11px] text-nq-muted leading-relaxed">
                      When enabled, your platform statistics are published at a shareable link. Your email is never exposed.
                    </p>
                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold text-nq-muted">Public handle</span>
                      <input
                        value={shareHandle}
                        onChange={(e) => setShareHandle(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-nq-input border border-nq-border text-xs font-mono focus:outline-none focus:border-nq-accent"
                      />
                    </label>
                    <div className="flex gap-2">
                      <button
                        onClick={() => saveSharing(true)}
                        disabled={shareBusy}
                        className="flex-1 px-3 py-2 rounded-lg text-[11px] font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] dark:hover:bg-[#38BDF8] disabled:opacity-50"
                      >
                        Enable sharing
                      </button>
                      <button
                        onClick={() => saveSharing(false)}
                        disabled={shareBusy}
                        className="px-3 py-2 rounded-lg text-[11px] font-semibold border border-nq-border bg-nq-surface text-nq-muted hover:text-nq-text disabled:opacity-50"
                      >
                        Disable
                      </button>
                    </div>
                    {analytics.consent?.publicProfileEnabled && (
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                        Sharing is enabled at{' '}
                        <Link to={`/profile/public/${analytics.consent.publicHandle}`} className="underline underline-offset-2 font-mono">
                          /profile/public/{analytics.consent.publicHandle}
                        </Link>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {connectTarget && (
        <ConnectModal
          platform={connectTarget}
          onClose={() => setConnectTarget(null)}
          onConnect={connectPlatform}
        />
      )}
      {manualTarget && (
        <ManualStatsModal
          connection={manualTarget}
          onClose={() => setManualTarget(null)}
          onSave={saveManualStats}
        />
      )}
    </div>
  )
}

/* ── Public (consent-gated) profile view ──────────────────────────────────── */
export function PublicCodingProfile() {
  const params = new URLSearchParams(window.location.search)
  const handle = window.location.pathname.split('/').pop()

  const [data, setData] = useState(null)
  const [state, setState] = useState('loading')

  useEffect(() => {
    api.get(`/api/coding-profiles/public/${encodeURIComponent(handle || '')}`)
      .then((r) => { setData(r.data); setState('ready') })
      .catch(() => setState('missing'))
  }, [handle])

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        {state === 'loading' && <div className="nq-skeleton h-40 rounded-2xl" />}
        {state === 'missing' && (
          <div className="rounded-2xl border border-nq-border bg-nq-card p-8 text-center">
            <AlertTriangle className="w-10 h-10 mx-auto text-amber-700 dark:text-amber-400 mb-3" aria-hidden="true" />
            <p className="text-sm font-bold">Profile not found</p>
            <p className="text-xs text-nq-muted mt-1">This handle does not exist or sharing is disabled{params.toString() ? '' : '.'}</p>
          </div>
        )}
        {state === 'ready' && (
          <>
            <div className="flex items-center gap-4">
              <span className="w-14 h-14 rounded-2xl bg-cyan-700 text-white dark:bg-[#22D3EE] dark:text-[#0B1017] flex items-center justify-center font-extrabold text-2xl">
                {data.username?.[0]?.toUpperCase() || 'D'}
              </span>
              <div>
                <h1 className="text-2xl font-extrabold">{data.username}</h1>
                <p className="text-xs text-nq-muted">Shared coding profile — statistics shown with per-platform provenance</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {data.platforms?.length ? data.platforms.map((p) => (
                <div key={p.platform} className="p-5 rounded-2xl border border-nq-border bg-nq-card space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold">{p.label || p.platform}</p>
                    {provenanceLabel(p.source) && (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${provenanceBadgeClass(p.source)}`}>
                        {provenanceLabel(p.source)}
                      </span>
                    )}
                  </div>
                  {safeExternalUrl(p.profileUrl) ? (
                    <a href={safeExternalUrl(p.profileUrl)} target="_blank" rel="noopener noreferrer" className="text-xs font-mono text-nq-accent-text hover:underline truncate block">
                      {p.handle}
                    </a>
                  ) : (
                    <span className="text-xs font-mono text-nq-muted truncate block">{p.handle}</span>
                  )}
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                    {[['Solved', formatStat(p.stats?.solvedTotal)], ['Easy', formatStat(p.stats?.easy)], ['Medium', formatStat(p.stats?.medium)], ['Hard', formatStat(p.stats?.hard)], ['Rating', formatStat(p.stats?.rating)], ['Repos', formatStat(p.stats?.repos)]].map(([l, v]) => (
                      <div key={l} className="flex justify-between"><dt className="text-nq-muted">{l}</dt><dd className="font-mono">{v}</dd></div>
                    ))}
                  </dl>
                </div>
              )) : (
                <p className="text-xs text-nq-muted">No platforms connected.</p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
