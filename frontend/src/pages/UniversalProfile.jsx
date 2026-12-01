import { useState, useEffect } from 'react'
import axios from 'axios'
import { GitBranch } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const API_BASE = 'http://localhost:5000'

const PLATFORMS = ['github', 'codeforces', 'leetcode', 'gfg', 'hackerrank', 'codechef']

function PlatformIcon({ platform }) {
  if (platform === 'github') return <GitBranch className="w-6 h-6 text-nx-text" />
  const configs = {
    codeforces: { abbr: 'CF', className: 'text-blue-400' },
    leetcode:   { abbr: 'LC', className: 'text-orange-400' },
    gfg:        { abbr: 'GFG', className: 'text-green-400' },
    hackerrank: { abbr: 'HR', className: 'text-teal-400' },
    codechef:   { abbr: 'CC', className: 'text-red-400' },
  }
  const { abbr, className } = configs[platform] || { abbr: platform.toUpperCase(), className: 'text-nx-muted' }
  return (
    <div className={`w-10 h-10 rounded-lg bg-nx-border flex items-center justify-center font-bold text-sm ${className}`}>
      {abbr}
    </div>
  )
}

function relativeTime(dateStr) {
  if (!dateStr) return 'Never'
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

const MANUAL_PLATFORMS = ['leetcode', 'gfg', 'hackerrank', 'codechef']

export default function UniversalProfile() {
  const { user, token } = useAuth()
  const authConfig = { headers: { Authorization: `Bearer ${token}` } }

  const [platforms, setPlatforms] = useState([])
  const [stats, setStats] = useState([])
  const [inputValues, setInputValues] = useState({})
  const [connectErrors, setConnectErrors] = useState({})
  const [syncLoading, setSyncLoading] = useState({})
  const [repos, setRepos] = useState([])
  const [reposLoading, setReposLoading] = useState(false)
  const [publicUrl] = useState(`${window.location.origin}/profile/public/${user?._id || user?.id}`)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    fetchPlatforms()
    fetchStats()
  }, [])

  function fetchPlatforms() {
    axios.get(`${API_BASE}/api/profile/platforms`, authConfig)
      .then(res => setPlatforms(res.data))
      .catch(() => {})
  }

  function fetchStats() {
    axios.get(`${API_BASE}/api/profile/stats`, authConfig)
      .then(res => setStats(res.data))
      .catch(() => {})
  }

  function fetchRepos() {
    setReposLoading(true)
    axios.get(`${API_BASE}/api/profile/github/repos`, authConfig)
      .then(res => setRepos(res.data))
      .catch(() => {})
      .finally(() => setReposLoading(false))
  }

  function getConnected(platform) {
    return platforms.find(p => p.platform === platform)
  }

  function getStats(platform) {
    return stats.find(s => s._id === platform || s.platform === platform)
  }

  async function handleConnect(platform) {
    const username = inputValues[platform] || ''
    if (!username.trim()) return
    setConnectErrors(prev => ({ ...prev, [platform]: '' }))
    try {
      await axios.post(`${API_BASE}/api/profile/connect`, { platform, username: username.trim() }, authConfig)
      fetchPlatforms()
      fetchStats()
      if (platform === 'github') fetchRepos()
    } catch (err) {
      setConnectErrors(prev => ({ ...prev, [platform]: err.response?.data?.error || 'Connection failed' }))
    }
  }

  async function handleDisconnect(platform) {
    try {
      await axios.delete(`${API_BASE}/api/profile/disconnect/${platform}`, authConfig)
      fetchPlatforms()
      fetchStats()
    } catch (err) {
      setConnectErrors(prev => ({ ...prev, [platform]: err.response?.data?.error || 'Disconnect failed' }))
    }
  }

  async function handleSync(platform) {
    setSyncLoading(prev => ({ ...prev, [platform]: true }))
    try {
      await axios.post(`${API_BASE}/api/profile/sync/${platform}`, {}, authConfig)
      fetchPlatforms()
      fetchStats()
      if (platform === 'github') fetchRepos()
    } catch (err) {
      setConnectErrors(prev => ({ ...prev, [platform]: err.response?.data?.error || 'Sync failed' }))
    } finally {
      setSyncLoading(prev => ({ ...prev, [platform]: false }))
    }
  }

  async function handleTogglePublic(platform, currentValue) {
    const connected = getConnected(platform)
    if (!connected) return
    const newValue = !currentValue
    try {
      await axios.post(`${API_BASE}/api/profile/connect`, {
        platform,
        username: connected.username,
        isPublic: newValue,
      }, authConfig)
      fetchPlatforms()
    } catch (err) {
      setConnectErrors(prev => ({ ...prev, [platform]: err.response?.data?.error || 'Update failed' }))
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(publicUrl).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  useEffect(() => {
    const gh = getConnected('github')
    if (gh) fetchRepos()
  }, [platforms])

  return (
    <div className="pt-16 bg-nx-bg min-h-screen">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-display font-bold text-nx-text mb-8">My Coding Profile</h1>

        {/* SECTION 1: Connected Platforms */}
        <section className="mb-10">
          <h2 className="text-lg font-semibold text-nx-text mb-4">Connected Platforms</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {PLATFORMS.map(platform => {
              const connected = getConnected(platform)
              const isManual = MANUAL_PLATFORMS.includes(platform)
              const isSyncable = platform === 'github' || platform === 'codeforces'
              return (
                <div key={platform} className="bg-nx-card border border-nx-border rounded-xl p-4 flex flex-col gap-2">
                  <PlatformIcon platform={platform} />
                  <span className="text-xs font-semibold text-nx-text capitalize">{platform}</span>

                  {connected ? (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 w-fit">Connected</span>
                  ) : (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-nx-border text-nx-muted w-fit">Not Connected</span>
                  )}

                  {connected ? (
                    <>
                      <p className="text-xs text-nx-text truncate">{connected.username}</p>
                      <p className="text-xs text-nx-muted">Synced: {relativeTime(connected.lastSyncedAt)}</p>
                      <button
                        onClick={() => handleDisconnect(platform)}
                        className="mt-1 text-xs text-red-400 hover:text-red-300 transition-colors text-left"
                      >
                        Disconnect
                      </button>
                      {isSyncable && (
                        <button
                          onClick={() => handleSync(platform)}
                          disabled={syncLoading[platform]}
                          className="text-xs text-nx-cyan hover:text-nx-text transition-colors text-left flex items-center gap-1"
                        >
                          {syncLoading[platform] && (
                            <span className="inline-block w-3 h-3 border-2 border-nx-cyan border-t-transparent rounded-full animate-spin" />
                          )}
                          Sync Now
                        </button>
                      )}
                      {isManual && (
                        <span className="text-xs text-nx-muted border border-nx-border rounded px-1.5 py-0.5 w-fit">Manual Stats</span>
                      )}
                    </>
                  ) : (
                    <div className="flex flex-col gap-1 mt-1">
                      <input
                        type="text"
                        placeholder="Username"
                        value={inputValues[platform] || ''}
                        onChange={e => setInputValues(prev => ({ ...prev, [platform]: e.target.value }))}
                        className="bg-nx-bg border border-nx-border rounded px-2 py-1 text-xs text-nx-text placeholder-nx-muted outline-none focus:border-nx-cyan transition-colors w-full"
                      />
                      <button
                        onClick={() => handleConnect(platform)}
                        className="text-xs bg-nx-cyan/10 text-nx-cyan border border-nx-cyan/30 rounded px-2 py-1 hover:bg-nx-cyan/20 transition-colors"
                      >
                        Connect
                      </button>
                    </div>
                  )}

                  {connectErrors[platform] && (
                    <div className="text-red-400 text-sm mt-1">{connectErrors[platform]}</div>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* SECTION 2: Stats Overview */}
        <section className="mb-10">
          <h2 className="text-lg font-semibold text-nx-text mb-4">Stats Overview</h2>
          {stats.length === 0 ? (
            <p className="text-nx-muted">No stats yet. Connect a platform and sync to see your stats here.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {stats.map(snap => {
                const platform = snap._id || snap.platform
                const isManual = MANUAL_PLATFORMS.includes(platform)
                return (
                  <div key={platform} className="bg-nx-card border border-nx-border rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <PlatformIcon platform={platform} />
                      <span className="text-sm font-semibold text-nx-text capitalize">{platform}</span>
                    </div>
                    {platform === 'github' && (
                      <div className="flex flex-col gap-1">
                        <p className="text-xs text-nx-muted">Public Repos: <span className="text-nx-text">{snap.publicRepos ?? '—'}</span></p>
                        <p className="text-xs text-nx-muted">Followers: <span className="text-nx-text">{snap.followers ?? '—'}</span></p>
                      </div>
                    )}
                    {platform === 'codeforces' && (
                      <div className="flex flex-col gap-1">
                        <p className="text-xs text-nx-muted">Rating: <span className="text-nx-text">{snap.contestRating ?? '—'}</span></p>
                        <p className="text-xs text-nx-muted">Rank: <span className="text-nx-text">{snap.contestRank ?? '—'}</span></p>
                        <p className="text-xs text-nx-muted">Contribution: <span className="text-nx-text">{snap.contributions ?? '—'}</span></p>
                      </div>
                    )}
                    {isManual && (
                      <div className="flex flex-col gap-1">
                        <p className="text-xs text-nx-text">Total Solved: <span className="text-nx-muted">{snap.totalSolved ?? '—'}</span></p>
                        <p className="text-xs text-nx-text">Contest Rating: <span className="text-nx-muted">{snap.contestRating ?? '—'}</span></p>
                        <p className="text-xs text-nx-muted italic mt-1">Stats not auto-synced — connect via official platform</p>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* SECTION 3: GitHub Details */}
        {getConnected('github') && (
          <section className="mb-10">
            <h2 className="text-lg font-semibold text-nx-text mb-4">GitHub Details</h2>
            {reposLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="animate-pulse bg-nx-card h-24 rounded-xl" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {repos.slice(0, 6).map(repo => (
                  <div key={repo.id} className="bg-nx-card border border-nx-border rounded-xl p-4 flex flex-col gap-1">
                    <a
                      href={repo.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-nx-cyan text-sm font-semibold hover:underline truncate"
                    >
                      {repo.name}
                    </a>
                    {repo.description && (
                      <p className="text-nx-muted text-xs truncate">{repo.description}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1">
                      {repo.language && (
                        <span className="text-xs bg-nx-border text-nx-muted px-2 py-0.5 rounded-full">{repo.language}</span>
                      )}
                      <span className="text-xs text-nx-muted">★ {repo.stargazers_count}</span>
                      <span className="text-xs text-nx-muted">⑂ {repo.forks_count}</span>
                    </div>
                  </div>
                ))}
                {repos.length === 0 && (
                  <p className="text-nx-muted text-sm col-span-3">No repositories found.</p>
                )}
              </div>
            )}
          </section>
        )}

        {/* SECTION 4: Public Profile */}
        <section className="mb-10">
          <h2 className="text-lg font-semibold text-nx-text mb-4">Public Profile</h2>
          <div className="bg-nx-card border border-nx-border rounded-xl p-6">
            <p className="text-sm text-nx-muted mb-4">Control which platforms appear on your public profile.</p>
            <div className="flex flex-col gap-3 mb-6">
              {PLATFORMS.map(platform => {
                const connected = getConnected(platform)
                if (!connected) return null
                return (
                  <div key={platform} className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id={`public-${platform}`}
                      checked={connected.isPublic ?? true}
                      onChange={() => handleTogglePublic(platform, connected.isPublic ?? true)}
                      className="w-4 h-4 accent-nx-cyan"
                    />
                    <label htmlFor={`public-${platform}`} className="text-sm text-nx-text capitalize">{platform}</label>
                  </div>
                )
              })}
              {platforms.length === 0 && (
                <p className="text-nx-muted text-sm">No platforms connected yet.</p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-xs text-nx-muted">Your shareable profile URL:</p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={publicUrl}
                  className="bg-nx-bg border border-nx-border rounded px-3 py-2 text-xs text-nx-muted flex-1 outline-none"
                />
                <button
                  onClick={handleCopy}
                  className="text-xs bg-nx-cyan/10 text-nx-cyan border border-nx-cyan/30 rounded px-3 py-2 hover:bg-nx-cyan/20 transition-colors whitespace-nowrap"
                >
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
