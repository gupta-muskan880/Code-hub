import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  ArrowRight,
  AlertCircle,
  RefreshCw,
  Code2,
} from 'lucide-react'

const DIFFICULTY_BADGE = {
  Easy: 'text-emerald-800 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/30',
  Medium: 'text-amber-800 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/30',
  Hard: 'text-rose-800 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/10 dark:border-rose-500/30',
}

function toSlug(title = '') {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
}

export function getExternalSourceLinks(problem) {
  const source = problem?.source || 'LeetCode'
  const title = problem?.title || ''
  const slug = toSlug(title)

  const links = []

  if (source === 'LeetCode') {
    links.push({
      label: 'LeetCode',
      href: `https://leetcode.com/problems/${slug}/`,
    })
  } else if (source === 'GFG') {
    links.push({
      label: 'GeeksforGeeks',
      href: `https://www.geeksforgeeks.org/explore?search=${encodeURIComponent(title)}`,
    })
  } else if (source === 'HackerRank') {
    links.push({
      label: 'HackerRank',
      href: `https://www.hackerrank.com/domains/algorithms`,
    })
  } else if (source === 'CSES') {
    links.push({
      label: 'CSES',
      href: 'https://cses.fi/problemset/',
    })
  } else if (source === 'Codeforces') {
    links.push({
      label: 'Codeforces',
      href: 'https://codeforces.com/problemset',
    })
  } else if (source === 'AtCoder') {
    links.push({
      label: 'AtCoder',
      href: 'https://atcoder.jp/',
    })
  }

  // Provide additional canonical reference lookups where applicable
  if (source !== 'GFG') {
    links.push({
      label: 'GFG',
      href: `https://www.geeksforgeeks.org/explore?search=${encodeURIComponent(title)}`,
    })
  }
  if (source !== 'HackerRank') {
    links.push({
      label: 'HackerRank',
      href: 'https://www.hackerrank.com/domains/algorithms',
    })
  }

  return links.slice(0, 2)
}

export default function PopularProblemsSection({
  problems = [],
  solvedIds = [],
  isAuthenticated = false,
  loading = false,
  error = null,
  onRetry,
}) {
  const solvedSet = new Set((solvedIds || []).map((id) => String(id)))

  return (
    <section aria-labelledby="popular-problems-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-nq-accent-text mb-1.5">
            Curated Practice Queue
          </p>
          <h2 id="popular-problems-heading" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-nq-text">
            Popular interview problems
          </h2>
          <p className="text-sm text-nq-muted mt-1">
            Live entries from the NexQode problem repository with complexity targets and source references.
          </p>
        </div>

        <Link
          to="/problems"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] dark:hover:bg-[#38BDF8] transition-colors shrink-0 self-start sm:self-auto"
        >
          <span>View All Problems</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {error ? (
        <div className="rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-nq-muted">
            <AlertCircle className="w-5 h-5 text-rose-700 dark:text-rose-400 shrink-0" aria-hidden="true" />
            <span>Could not fetch interview problems from the backend.</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-nq-border dark:bg-nq-surface dark:text-nq-text"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      ) : loading ? (
        <div className="rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none overflow-hidden animate-pulse" aria-busy="true">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="px-5 py-4 border-b border-nq-border last:border-b-0 flex items-center justify-between gap-4">
              <div className="h-4 w-48 rounded bg-nq-surface" />
              <div className="h-4 w-20 rounded bg-nq-surface" />
              <div className="h-4 w-24 rounded bg-nq-surface hidden sm:block" />
            </div>
          ))}
        </div>
      ) : problems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none p-10 text-center">
          <Code2 className="w-8 h-8 text-nq-muted mx-auto mb-3" aria-hidden="true" />
          <p className="text-sm font-semibold text-nq-text">No problems available yet</p>
          <p className="text-xs text-nq-muted mt-1">Check back once the problem repository is populated.</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none overflow-hidden">
          {/* Desktop / Tablet Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-nq-border bg-nq-surface text-[11px] font-bold uppercase tracking-wider text-nq-muted">
                  <th scope="col" className="py-3.5 pl-5 pr-3 w-28">Status</th>
                  <th scope="col" className="py-3.5 px-3">Problem</th>
                  <th scope="col" className="py-3.5 px-3">Difficulty</th>
                  <th scope="col" className="py-3.5 px-3">Topic</th>
                  <th scope="col" className="py-3.5 px-3">Source Ref</th>
                  <th scope="col" className="py-3.5 pl-3 pr-5 text-right">Practice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nq-border text-sm">
                {problems.map((p) => {
                  const isSolved = solvedSet.has(String(p._id))
                  const sourceLinks = getExternalSourceLinks(p)
                  return (
                    <tr key={p._id} className="hover:bg-nq-card-hover/70 transition-colors">
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                        {isAuthenticated ? (
                          isSolved ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>Solved</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-nq-muted">
                              <Circle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Unsolved</span>
                            </span>
                          )
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-nq-subtle">
                            <Circle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Ready</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3">
                        <Link
                          to={`/problems/${p._id}`}
                          className="font-semibold text-nq-text hover:text-nq-accent-text transition-colors"
                        >
                          {p.title}
                        </Link>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-md border ${
                            DIFFICULTY_BADGE[p.difficulty] || DIFFICULTY_BADGE.Medium
                          }`}
                        >
                          {p.difficulty}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex flex-wrap gap-1.5">
                          {(p.tags || []).slice(0, 2).map((tag) => (
                            <Link
                              key={tag}
                              to={`/problems?tag=${encodeURIComponent(tag)}`}
                              className="text-xs px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-nq-border dark:bg-nq-surface dark:text-nq-muted dark:hover:text-nq-text transition-colors"
                            >
                              {tag}
                            </Link>
                          ))}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-nq-text">{p.source || 'LeetCode'}</span>
                          <span className="text-nq-border" aria-hidden="true">·</span>
                          <div className="flex items-center gap-1.5">
                            {sourceLinks.map((refLink) => (
                              <a
                                key={refLink.label}
                                href={refLink.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open ${p.title} reference on ${refLink.label}`}
                                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:underline dark:text-nq-accent-text dark:hover:text-nq-accent-text"
                              >
                                <span>{refLink.label}</span>
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </a>
                            ))}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <Link
                          to={`/problems/${p._id}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-nq-accent-text hover:underline"
                        >
                          <span>Solve</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Stack (360px - 767px) */}
          <div className="md:hidden divide-y divide-nq-border">
            {problems.map((p) => {
              const isSolved = solvedSet.has(String(p._id))
              const sourceLinks = getExternalSourceLinks(p)
              return (
                <div key={p._id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/problems/${p._id}`}
                      className="text-sm font-bold text-nq-text hover:text-nq-accent-text"
                    >
                      {p.title}
                    </Link>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded border shrink-0 ${
                        DIFFICULTY_BADGE[p.difficulty] || DIFFICULTY_BADGE.Medium
                      }`}
                    >
                      {p.difficulty}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(p.tags || []).slice(0, 2).map((tag) => (
                      <Link
                        key={tag}
                        to={`/problems?tag=${encodeURIComponent(tag)}`}
                        className="text-[11px] px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-700 dark:border-nq-border dark:bg-nq-surface dark:text-nq-muted"
                      >
                        {tag}
                      </Link>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <div className="flex items-center gap-2">
                      {isAuthenticated && isSolved ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Solved</span>
                        </span>
                      ) : (
                        <span className="text-nq-muted">{p.source || 'LeetCode'}</span>
                      )}
                      {sourceLinks.map((refLink) => (
                        <a
                          key={refLink.label}
                          href={refLink.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-[11px] text-slate-600 hover:text-slate-900 hover:underline dark:text-nq-accent-text dark:hover:text-nq-accent-text"
                        >
                          <span>{refLink.label}</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      ))}
                    </div>

                    <Link
                      to={`/problems/${p._id}`}
                      className="inline-flex items-center gap-1 font-bold text-nq-accent-text"
                    >
                      <span>Solve</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
