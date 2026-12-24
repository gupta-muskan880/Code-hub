import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Search,
  Code2,
  CheckCircle2,
  Mic,
  X,
  Tag,
  AlertCircle,
  RefreshCw,
  ExternalLink,
} from 'lucide-react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import { getExternalSourceLinks } from '../components/PopularProblemsSection'

const diffStyle = {
  Easy: 'text-emerald-800 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/30',
  Medium: 'text-amber-800 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/30',
  Hard: 'text-rose-800 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/10 dark:border-rose-500/30',
}

const diffDot = {
  Easy: 'bg-emerald-600 dark:bg-emerald-400',
  Medium: 'bg-amber-600 dark:bg-amber-400',
  Hard: 'bg-rose-600 dark:bg-rose-400',
}

const CORE_TOPICS = [
  'Array',
  'String',
  'Linked List',
  'Stack',
  'Queue',
  'Tree',
  'Graph',
  'Dynamic Programming',
  'Greedy',
  'Backtracking',
  'Binary Search',
  'Heap',
]

const PAGE_SIZE = 24

export default function Problems() {
  const { token } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const [problems, setProblems] = useState([])
  const [solvedIds, setSolvedIds] = useState([])
  const [filter, setFilter] = useState(() => searchParams.get('difficulty') || 'All')
  const [selectedTag, setSelectedTag] = useState(() => searchParams.get('tag') || 'All')
  const [selectedSource, setSelectedSource] = useState(() => searchParams.get('source') || 'All')
  const [search, setSearch] = useState(() => searchParams.get('q') || '')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchProblems = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/problems?limit=1000')
      const data = Array.isArray(res.data) ? res.data : res.data.problems || []
      setProblems(data)
    } catch (err) {
      console.error('Fetch problems error:', err)
      setProblems([])
      setError('Unable to load problems from the backend. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchProblems()
  }, [fetchProblems])

  useEffect(() => {
    if (!token) {
      setSolvedIds([])
      return
    }
    api
      .get('/user/stats')
      .then((res) => setSolvedIds(res.data?.solvedProblems || []))
      .catch(() => setSolvedIds([]))
  }, [token])

  // Sync URL query params -> local filter state on external navigation
  useEffect(() => {
    const urlTag = searchParams.get('tag') || 'All'
    const urlDiff = searchParams.get('difficulty') || 'All'
    const urlSource = searchParams.get('source') || 'All'
    const urlQ = searchParams.get('q') || ''
    setSelectedTag(urlTag)
    setFilter(urlDiff)
    setSelectedSource(urlSource)
    setSearch(urlQ)
  }, [searchParams])

  const updateParams = (next) => {
    const params = new URLSearchParams()
    const nextDiff = next.difficulty ?? filter
    const nextTag = next.tag ?? selectedTag
    const nextSource = next.source ?? selectedSource
    const nextQ = next.q ?? search

    if (nextDiff && nextDiff !== 'All') params.set('difficulty', nextDiff)
    if (nextTag && nextTag !== 'All') params.set('tag', nextTag)
    if (nextSource && nextSource !== 'All') params.set('source', nextSource)
    if (nextQ && nextQ.trim()) params.set('q', nextQ.trim())

    setSearchParams(params, { replace: true })
    setPage(1)
  }

  const resetFilters = () => {
    setSearch('')
    setFilter('All')
    setSelectedTag('All')
    setSelectedSource('All')
    setPage(1)
    setSearchParams({}, { replace: true })
  }

  const allTags = useMemo(() => {
    const tagCounts = {}
    problems.forEach((p) =>
      (p.tags || []).forEach((t) => {
        tagCounts[t] = (tagCounts[t] || 0) + 1
      })
    )
    const merged = new Set(CORE_TOPICS)
    Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 18)
      .forEach(([tag]) => merged.add(tag))
    if (selectedTag && selectedTag !== 'All') merged.add(selectedTag)
    return ['All', ...Array.from(merged)]
  }, [problems, selectedTag])

  const allSources = useMemo(() => {
    const srcSet = new Set(problems.map((p) => p.source).filter(Boolean))
    return ['All', ...Array.from(srcSet)]
  }, [problems])

  const solvedSet = useMemo(() => new Set(solvedIds.map(String)), [solvedIds])

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    return problems
      .filter((p) => filter === 'All' || p.difficulty === filter)
      .filter(
        (p) =>
          selectedSource === 'All' ||
          (p.source && p.source.toLowerCase() === selectedSource.toLowerCase())
      )
      .filter(
        (p) =>
          selectedTag === 'All' ||
          (p.tags && p.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase()))
      )
      .filter((p) => {
        if (!q) return true
        return (
          p.title?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          (p.tags && p.tags.some((t) => t.toLowerCase().includes(q)))
        )
      })
  }, [problems, filter, selectedSource, selectedTag, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [filtered, page])

  const counts = useMemo(
    () => ({
      all: problems.length,
      easy: problems.filter((p) => p.difficulty === 'Easy').length,
      medium: problems.filter((p) => p.difficulty === 'Medium').length,
      hard: problems.filter((p) => p.difficulty === 'Hard').length,
    }),
    [problems]
  )

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-nq-accent-text mb-1.5">
              Practice Repository
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              DSA Problem Hub
            </h1>
            <p className="text-sm mt-1 text-nq-muted">
              {loading
                ? 'Loading indexed challenges...'
                : `Browse ${problems.length} problems with multi-language execution and AI guidance.`}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs px-3 py-1.5 rounded-lg font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30 inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400" aria-hidden="true" />
              <span>{counts.easy} Easy</span>
            </span>
            <span className="text-xs px-3 py-1.5 rounded-lg font-semibold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30 inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-400" aria-hidden="true" />
              <span>{counts.medium} Medium</span>
            </span>
            <span className="text-xs px-3 py-1.5 rounded-lg font-semibold bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/30 inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-600 dark:bg-rose-400" aria-hidden="true" />
              <span>{counts.hard} Hard</span>
            </span>
          </div>
        </div>

        {/* Filters & Search Bar */}
        <div className="p-4 rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none mb-7">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Search Input */}
            <div className="md:col-span-5 relative">
              <label htmlFor="problems-search-input" className="sr-only">
                Search problems
              </label>
              <span className="absolute inset-y-0 left-3.5 flex items-center text-nq-muted pointer-events-none">
                <Search className="w-4 h-4" aria-hidden="true" />
              </span>
              <input
                id="problems-search-input"
                type="text"
                placeholder="Search by title, concepts, or tags..."
                value={search}
                onChange={(e) => {
                  const v = e.target.value
                  setSearch(v)
                  updateParams({ q: v })
                }}
                className="w-full pl-10 pr-9 py-2.5 text-sm rounded-lg border border-slate-300 bg-nq-input text-nq-text placeholder-slate-500 focus:outline-none focus:border-cyan-700 dark:border-nq-border dark:placeholder-nq-subtle dark:focus:border-[#22D3EE]"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearch('')
                    updateParams({ q: '' })
                  }}
                  className="absolute inset-y-0 right-3 flex items-center text-nq-muted hover:text-nq-text"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Difficulty Filter */}
            <div className="md:col-span-4 flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
              {['All', 'Easy', 'Medium', 'Hard'].map((f) => {
                const active = filter === f
                return (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setFilter(f)
                      updateParams({ difficulty: f })
                    }}
                    className={`px-3.5 py-2.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors border ${
                      active
                        ? 'bg-cyan-700 text-white border-transparent hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] dark:hover:bg-[#38BDF8]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900 dark:bg-nq-surface dark:text-nq-muted dark:border-nq-border dark:hover:text-nq-text'
                    }`}
                  >
                    {f}
                  </button>
                )
              })}
            </div>

            {/* Source Filter */}
            <div className="md:col-span-3">
              <label htmlFor="problems-source-select" className="sr-only">
                Filter by source
              </label>
              <select
                id="problems-source-select"
                value={selectedSource}
                onChange={(e) => {
                  setSelectedSource(e.target.value)
                  updateParams({ source: e.target.value })
                }}
                className="w-full py-2.5 px-3 text-xs rounded-lg border border-slate-300 bg-nq-input text-slate-700 font-semibold hover:border-slate-400 focus:outline-none focus:border-cyan-700 dark:border-nq-border dark:text-nq-text dark:hover:border-nq-border dark:focus:border-[#22D3EE]"
              >
                {allSources.map((s) => (
                  <option key={s} value={s}>
                    Source: {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Topic Tags Row */}
          {allTags.length > 1 && (
            <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-slate-200 dark:border-nq-border overflow-x-auto pb-1">
              <span className="text-xs text-slate-600 dark:text-nq-muted mr-1 font-semibold whitespace-nowrap inline-flex items-center gap-1">
                <Tag className="w-3 h-3" aria-hidden="true" />
                <span>Topics:</span>
              </span>
              {allTags.map((t) => {
                const active = selectedTag.toLowerCase() === t.toLowerCase()
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedTag(t)
                      updateParams({ tag: t })
                    }}
                    className={`text-xs px-3 py-1 rounded-md border whitespace-nowrap font-medium transition-colors ${
                      active
                        ? 'bg-cyan-50 text-cyan-800 border-cyan-300 font-bold dark:bg-[#22D3EE]/15 dark:text-nq-accent-text dark:border-[#22D3EE]/50'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900 dark:bg-nq-surface dark:text-nq-muted dark:border-nq-border dark:hover:text-nq-text'
                    }`}
                  >
                    {t}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none p-10 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-rose-700 dark:text-rose-400 mx-auto" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-bold text-nq-text">Failed to load problems</h2>
              <p className="text-xs text-nq-muted mt-1">{error}</p>
            </div>
            <button
              type="button"
              onClick={fetchProblems}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017]"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Loading Skeletons */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none rounded-2xl p-5 animate-pulse">
                <div className="flex justify-between mb-4">
                  <div className="h-5 bg-nq-surface rounded w-16" />
                  <div className="h-5 bg-nq-surface rounded w-20" />
                </div>
                <div className="h-5 bg-nq-surface rounded w-3/4 mb-3" />
                <div className="h-4 bg-nq-surface rounded w-full mb-2" />
                <div className="h-4 bg-nq-surface rounded w-2/3 mb-5" />
                <div className="h-9 bg-nq-surface rounded-lg" />
              </div>
            ))}
          </div>
        )}

        {/* Problems Grid */}
        {!loading && !error && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-nq-muted mb-4 px-0.5">
              <span>
                Showing{' '}
                <strong className="text-nq-text">
                  {filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
                  {Math.min(page * PAGE_SIZE, filtered.length)}
                </strong>{' '}
                of <strong className="text-nq-text">{filtered.length}</strong> matching problems
              </span>
              {(filter !== 'All' || selectedTag !== 'All' || selectedSource !== 'All' || search) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-nq-accent-text hover:underline"
                >
                  Clear active filters
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginated.map((p, i) => {
                const isSolved = solvedSet.has(String(p._id))
                const extLinks = getExternalSourceLinks(p)
                return (
                  <div
                    key={p._id}
                    className="border border-slate-200 bg-nq-card shadow-sm hover:border-slate-300 hover:shadow-md dark:border-nq-border dark:shadow-none dark:hover:border-nq-border-strong dark:hover:shadow-none rounded-2xl p-5 flex flex-col justify-between transition-all group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-md border inline-flex items-center gap-1.5 ${
                            diffStyle[p.difficulty] || diffStyle.Medium
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${diffDot[p.difficulty] || 'bg-amber-600 dark:bg-amber-400'}`} aria-hidden="true" />
                          <span>{p.difficulty}</span>
                        </span>

                        <div className="flex items-center gap-2">
                          {isSolved && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Solved</span>
                            </span>
                          )}
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-700 dark:border-nq-border dark:bg-nq-surface dark:text-nq-muted">
                            {p.source || 'LeetCode'}
                          </span>
                        </div>
                      </div>

                      <h2 className="text-base font-bold mb-2 text-nq-text group-hover:text-nq-accent-text transition-colors line-clamp-1 flex items-center gap-1.5">
                        <span className="text-slate-600 dark:text-nq-subtle font-mono text-xs">
                          #{(page - 1) * PAGE_SIZE + i + 1}
                        </span>
                        <span className="truncate">{p.title}</span>
                      </h2>

                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {p.tags?.slice(0, 3).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => {
                              setSelectedTag(t)
                              updateParams({ tag: t })
                            }}
                            className="text-[11px] px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-nq-border dark:bg-nq-surface dark:text-nq-muted dark:hover:text-nq-text font-medium"
                          >
                            {t}
                          </button>
                        ))}
                        {p.timeComplexity && (
                          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-cyan-800 dark:bg-nq-surface dark:border-nq-border dark:text-nq-accent-text font-mono">
                            {p.timeComplexity}
                          </span>
                        )}
                      </div>

                      {/* External reference links */}
                      <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-nq-subtle mb-4">
                        <span>Ref:</span>
                        {extLinks.map((refLink) => (
                          <a
                            key={refLink.label}
                            href={refLink.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-slate-600 hover:text-slate-900 hover:underline dark:text-nq-accent-text dark:hover:text-nq-accent-text"
                          >
                            <span>{refLink.label}</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-200 dark:border-nq-border">
                      <Link
                        to={`/problems/${p._id}`}
                        className="inline-flex items-center justify-center gap-1.5 text-xs font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] dark:hover:bg-[#38BDF8] px-3 py-2 rounded-lg transition-colors"
                      >
                        <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Solve</span>
                      </Link>
                      <Link
                        to="/interview"
                        state={{ problem: p }}
                        className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 hover:text-slate-900 dark:border-nq-border dark:bg-nq-surface dark:text-nq-text dark:hover:border-nq-border-strong transition-colors"
                      >
                        <Mic className="w-3.5 h-3.5 text-cyan-700 dark:text-nq-accent-text" aria-hidden="true" />
                        <span>Mock AI</span>
                      </Link>
                    </div>
                  </div>
                )
              })}

              {/* Empty State */}
              {filtered.length === 0 && (
                <div className="col-span-full text-center py-16 rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none">
                  <Search className="w-10 h-10 mx-auto text-nq-muted mb-3" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-nq-text">No Matching Problems Found</h2>
                  <p className="text-xs mt-1 text-nq-muted">
                    Adjust your search keywords, difficulty filter, or topic selection.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-4 px-5 py-2.5 text-xs font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] rounded-lg dark:hover:bg-[#38BDF8]"
                  >
                    Reset All Filters
                  </button>
                </div>
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <nav aria-label="Problem list pagination" className="flex items-center justify-center gap-2 mt-10 flex-wrap">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1))
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  className="px-3.5 py-2 rounded-lg text-xs font-bold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 dark:border-nq-border dark:bg-nq-card dark:text-nq-text dark:hover:border-nq-border-strong disabled:opacity-40"
                >
                  Prev
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                  .filter((pNum) => pNum === 1 || pNum === totalPages || Math.abs(pNum - page) <= 2)
                  .reduce((acc, pNum, idx, arr) => {
                    if (idx > 0 && pNum - arr[idx - 1] > 1) acc.push('...')
                    acc.push(pNum)
                    return acc
                  }, [])
                  .map((item, idx) =>
                    item === '...' ? (
                      <span key={`dots-${idx}`} className="px-2 text-xs text-nq-subtle">
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        aria-current={page === item ? 'page' : undefined}
                        onClick={() => {
                          setPage(item)
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                        className={`w-9 h-9 rounded-lg text-xs font-bold border transition-colors ${
                          page === item
                            ? 'bg-cyan-700 text-white border-transparent hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017]'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50 hover:text-slate-900 dark:bg-nq-card dark:border-nq-border dark:text-nq-muted dark:hover:text-nq-text'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}
                <button
                  type="button"
                  disabled={page === totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1))
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  className="px-3.5 py-2 rounded-lg text-xs font-bold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 dark:border-nq-border dark:bg-nq-card dark:text-nq-text dark:hover:border-nq-border-strong disabled:opacity-40"
                >
                  Next
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  )
}
