import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, ExternalLink, ChevronRight, AlertCircle } from 'lucide-react'

const API = 'http://localhost:5000'

const diffStyle = {
  Easy:   'text-green-400 bg-green-500/10 border-green-500/20',
  Medium: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  Hard:   'text-red-400 bg-red-500/10 border-red-500/20',
}

const sourceStyle = {
  LeetCode:   'text-orange-400 bg-orange-500/10 border-orange-500/20',
  GFG:        'text-green-400 bg-green-500/10 border-green-500/20',
  HackerRank: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
}

const sourceUrls = {
  LeetCode:   'https://leetcode.com',
  GFG:        'https://geeksforgeeks.org',
  HackerRank: 'https://hackerrank.com',
}

export default function Problems() {
  const [problems, setProblems]     = useState([])
  const [filter, setFilter]         = useState('All')
  const [search, setSearch]         = useState('')
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const tag = searchParams.get('tag')

  useEffect(() => {
    setLoading(true)
    setError(false)
    fetch(`${API}/problems?limit=2000`)
      .then(r => { if (!r.ok) throw new Error(); return r.json() })
      .then(data => setProblems(Array.isArray(data) ? data : []))
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [])

  const filtered = problems
    .filter(p => filter === 'All' || p.difficulty === filter)
    .filter(p => p.title?.toLowerCase().includes(search.toLowerCase()))
    .filter(p => !tag || p.tags?.some(t => t.toLowerCase().includes(tag.toLowerCase())))

  const anyFilterActive = tag !== null || filter !== 'All' || search !== ''

  function clearTag() {
    const next = new URLSearchParams(searchParams)
    next.delete('tag')
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="pt-14 min-h-screen bg-nx-bg" >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">

        {/* Header */}
        <div className="mb-8">
          <h1 className="font-display font-bold text-2xl text-nx-text mb-1">
            Problem Library
          </h1>
          <p className="text-nx-muted text-sm">
            {loading ? 'Loading…' : anyFilterActive
              ? `${filtered.length} of ${problems.length} problems`
              : `${problems.length} curated problems · LeetCode, GFG & HackerRank`
            }
          </p>
        </div>

        {/* Search + Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-nx-muted pointer-events-none" />
            <input
              type="text"
              placeholder="Search problems…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-sm text-nx-text placeholder-nx-muted/50 border border-nx-border rounded-xl focus:outline-none focus:border-nx-cyan/50 transition-colors"
              style={{ background: 'var(--bg-card)' }}
            />
          </div>
          <div className="flex gap-2">
            {['All', 'Easy', 'Medium', 'Hard'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                  filter === f
                    ? 'border-nx-cyan text-nx-bg font-semibold'
                    : 'border-nx-border text-nx-muted hover:border-nx-border/80 hover:text-nx-text'
                }`}
                style={filter === f ? { background: '#22D3EE' } : { background: '#111827' }}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Active tag chip */}
        {tag && (
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xs text-nx-muted">Tag:</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-nx-cyan bg-nx-cyan/10 border border-nx-cyan/30 px-3 py-1 rounded-full">
              {tag}
              <span className="text-nx-muted">({filtered.length})</span>
              <button onClick={clearTag} aria-label="Clear tag filter" className="ml-1 hover:text-nx-text transition">✕</button>
            </span>
          </div>
        )}

        {/* Stats row */}
        {!loading && !error && (
          <div className="flex gap-3 mb-8 flex-wrap">
            {['Easy', 'Medium', 'Hard'].map(d => (
              <button
                key={d}
                onClick={() => setFilter(filter === d ? 'All' : d)}
                className={`text-xs font-semibold px-3 py-1 rounded-full border transition-colors ${diffStyle[d]} ${
                  filter === d ? 'ring-1 ring-current' : 'opacity-80 hover:opacity-100'
                }`}
              >
                {problems.filter(p => p.difficulty === d).length} {d}
              </button>
            ))}
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <AlertCircle className="w-10 h-10 text-nx-border mb-4" />
            <p className="text-nx-text font-semibold mb-1">Could not load problems</p>
            <p className="text-nx-muted text-sm mb-4">Make sure the backend is running on port 5000</p>
            <button
              onClick={() => { setError(false); setLoading(true); fetch(`${API}/problems?limit=2000`).then(r=>r.json()).then(d=>setProblems(d)).catch(()=>setError(true)).finally(()=>setLoading(false)) }}
              className="text-sm text-nx-cyan border border-nx-cyan/30 px-4 py-2 rounded-xl hover:bg-nx-cyan/10 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="rounded-2xl border border-nx-border p-5 animate-pulse" style={{ background: 'var(--bg-card)' }}>
                <div className="flex justify-between mb-3">
                  <div className="h-5 bg-nx-border/50 rounded-full w-16" />
                  <div className="h-5 bg-nx-border/50 rounded-full w-20" />
                </div>
                <div className="h-4 bg-nx-border/40 rounded w-3/4 mb-2" />
                <div className="h-3 bg-nx-border/30 rounded w-full mb-1" />
                <div className="h-3 bg-nx-border/30 rounded w-2/3 mb-4" />
                <div className="flex gap-2">
                  <div className="h-5 bg-nx-border/30 rounded-full w-14" />
                  <div className="h-5 bg-nx-border/30 rounded-full w-14" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Problem Cards */}
        {!loading && !error && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((p, i) => (
                <div
                  key={p._id}
                  className="rounded-2xl border border-nx-border p-5 flex flex-col hover:border-nx-cyan/30 transition-colors group"
                  style={{ background: 'var(--bg-card)' }}
                >
                  {/* Top row */}
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${diffStyle[p.difficulty]}`}>
                      {p.difficulty}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${sourceStyle[p.source] || 'text-nx-muted bg-nx-border/20 border-nx-border'}`}>
                        {p.source || 'Custom'}
                      </span>
                      {sourceUrls[p.source] && (
                        <a
                          href={sourceUrls[p.source]}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          className="text-nx-muted hover:text-nx-text transition-colors"
                          aria-label={`Open ${p.source}`}
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="text-nx-text font-semibold text-sm mb-3 group-hover:text-nx-cyan transition-colors leading-snug flex-1">
                    {p.title}
                  </h3>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1 mb-4">
                    {p.tags?.slice(0, 3).map(t => (
                      <span
                        key={t}
                        className="text-xs text-nx-muted px-2 py-0.5 rounded-full border border-nx-border"
                        style={{ background: 'rgba(38,53,74,0.4)' }}
                      >
                        {t}
                      </span>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 mt-auto">
                    <Link
                      to={`/problems/${p._id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1 text-xs font-semibold text-nx-cyan border border-nx-cyan/30 px-3 py-2 rounded-xl hover:bg-nx-cyan hover:text-nx-bg transition-colors"
                    >
                      Solve <ChevronRight className="w-3 h-3" />
                    </Link>
                    <Link
                      to="/interview"
                      state={{ problem: p }}
                      className="inline-flex items-center justify-center text-xs font-semibold text-nx-indigo border border-nx-indigo/30 px-3 py-2 rounded-xl hover:bg-nx-indigo hover:text-nx-text transition-colors"
                      aria-label="Practice interview"
                    >
                      Interview
                    </Link>
                  </div>
                </div>
              ))}

              {/* Empty state */}
              {filtered.length === 0 && (
                <div className="col-span-3 flex flex-col items-center justify-center py-16 text-center">
                  <Search className="w-8 h-8 text-nx-border mb-3" />
                  <p className="text-nx-text font-semibold mb-1">No problems found</p>
                  <p className="text-nx-muted text-sm">Try adjusting your search or filters</p>
                  <button
                    onClick={() => { setSearch(''); setFilter('All'); clearTag() }}
                    className="mt-4 text-xs text-nx-cyan hover:underline"
                  >
                    Clear all filters
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
