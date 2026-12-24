import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import { Bookmark, Code2, Trash2, ArrowRight, Zap, FolderCheck, ExternalLink } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const diffStyle = {
  Easy: 'text-emerald-800 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/30',
  Medium: 'text-amber-800 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/30',
  Hard: 'text-rose-800 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/10 dark:border-rose-500/30',
}

export default function Bookmarks() {
  const [bookmarks, setBookmarks] = useState([])
  const [loading, setLoading] = useState(true)
  const { token } = useAuth()

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }
    api
      .get('/user/bookmarks')
      .then((r) => setBookmarks(r.data))
      .catch((err) => console.error('Bookmarks fetch error:', err))
      .finally(() => setLoading(false))
  }, [token])

  const removeBookmark = async (id) => {
    try {
      await api.post(`/user/bookmark/${id}`)
      setBookmarks((prev) => prev.filter((b) => b._id !== id))
    } catch (err) {
      console.error('Remove bookmark error:', err)
    }
  }

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-nq-card border border-nq-border text-nq-accent-text mb-3">
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Personal Repository</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Bookmarked Challenges
            </h1>
            <p className="text-sm mt-1 max-w-xl text-nq-muted">
              Your revision deck for high-frequency algorithms, edge cases, and interview prep.
            </p>
          </div>

          <div className="px-4 py-2.5 rounded-xl border border-nq-border bg-nq-card flex items-center gap-3">
            <span className="text-xs text-nq-muted font-medium">Saved Items:</span>
            <span className="text-sm font-bold text-nq-accent-text font-mono">{bookmarks.length} Problems</span>
          </div>
        </div>

        {loading && (
          <div className="space-y-3" aria-busy="true">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="p-5 rounded-2xl border border-nq-border bg-nq-card animate-pulse h-24" />
            ))}
          </div>
        )}

        {!loading && bookmarks.length === 0 && (
          <div className="text-center py-16 px-6 rounded-2xl border border-nq-border bg-nq-card">
            <div className="w-14 h-14 rounded-xl bg-nq-surface border border-nq-border flex items-center justify-center text-nq-accent-text mx-auto mb-4">
              <FolderCheck className="w-7 h-7" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold mb-2">No Saved Bookmarks Yet</h2>
            <p className="text-xs max-w-md mx-auto mb-6 leading-relaxed text-nq-muted">
              Pin problems while practicing to revisit tricky patterns and edge cases later.
            </p>
            <Link
              to="/problems"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] font-bold text-xs dark:hover:bg-[#38BDF8]"
            >
              <Code2 className="w-4 h-4" aria-hidden="true" />
              <span>Browse Problem Library</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        )}

        {!loading && bookmarks.length > 0 && (
          <div className="space-y-3">
            {bookmarks.map((p) => (
              <div
                key={p._id}
                className="group p-5 rounded-2xl border border-slate-200 bg-nq-card shadow-sm hover:border-slate-300 dark:border-nq-border dark:shadow-none dark:hover:border-nq-border-strong flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded border ${diffStyle[p.difficulty] || diffStyle.Medium}`}>
                      {p.difficulty}
                    </span>
                    <span className="text-xs text-slate-700 font-medium px-2 py-0.5 rounded bg-slate-50 border border-slate-200 dark:text-nq-muted dark:bg-nq-surface dark:border-nq-border">
                      {p.source || 'Standard'}
                    </span>
                    {p.timeComplexity && (
                      <span className="text-xs text-cyan-800 font-mono px-2 py-0.5 rounded bg-slate-50 border border-slate-200 dark:text-nq-accent-text dark:bg-nq-surface dark:border-nq-border">
                        {p.timeComplexity}
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-bold group-hover:text-nq-accent-text transition-colors">
                    <Link to={`/problems/${p._id}`} className="hover:underline inline-flex items-center gap-1.5">
                      <span>{p.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
                    </Link>
                  </h2>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <Link
                    to={`/problems/${p._id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] dark:hover:bg-[#38BDF8]"
                  >
                    <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Solve</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeBookmark(p._id)}
                    aria-label={`Remove ${p.title} from bookmarks`}
                    className="p-2 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50 border border-slate-300 dark:text-nq-muted dark:hover:text-rose-400 dark:hover:bg-rose-500/10 dark:border-nq-border transition-colors"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
