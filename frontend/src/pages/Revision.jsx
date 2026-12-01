import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

const API = 'http://localhost:5000'

const DIFF_STYLE = {
  Easy:   'text-green-400 bg-green-400/10 border border-green-400/20',
  Medium: 'text-yellow-400 bg-yellow-400/10 border border-yellow-400/20',
  Hard:   'text-red-400 bg-red-400/10 border border-red-400/20',
}

const RATING_BUTTONS = [
  { label: 'Again', value: 'again', className: 'bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30' },
  { label: 'Hard',  value: 'hard',  className: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 hover:bg-yellow-500/30' },
  { label: 'Good',  value: 'good',  className: 'bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30' },
  { label: 'Easy',  value: 'easy',  className: 'bg-blue-500/20 text-blue-400 border border-blue-500/30 hover:bg-blue-500/30' },
]

export default function Revision() {
  const { token } = useAuth()
  const [dueProblems, setDueProblems] = useState([])
  const [stats, setStats] = useState({ total: 0, dueToday: 0, reviewedToday: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [ratingLoading, setRatingLoading] = useState({})

  const authHeader = token ? { Authorization: `Bearer ${token}` } : {}

  const fetchData = async () => {
    try {
      const [dueRes, statsRes] = await Promise.all([
        axios.get(`${API}/api/revision/due`,   { headers: authHeader }),
        axios.get(`${API}/api/revision/stats`, { headers: authHeader }),
      ])
      setDueProblems(dueRes.data)
      setStats(statsRes.data)
    } catch {
      setError('Failed to load revision queue.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const handleRate = async (item, result) => {
    setRatingLoading(prev => ({ ...prev, [item._id]: true }))
    try {
      await axios.post(
        `${API}/api/revision/result/${item.problemId._id}`,
        { result },
        { headers: authHeader }
      )
      await fetchData()
    } catch {
      // swallow — user can retry
    } finally {
      setRatingLoading(prev => ({ ...prev, [item._id]: false }))
    }
  }

  return (
    <div className="pt-14 min-h-screen bg-[#090D14]">
      <div className="max-w-4xl mx-auto px-4 py-10">

        {/* Header */}
        <h1 className="text-2xl font-bold text-[#F8FAFC] mb-6">Revision Queue</h1>

        {/* Stats bar */}
        <div className="flex gap-3 mb-8 flex-wrap">
          <span className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 text-[#22D3EE]">
            {stats.dueToday} due today
          </span>
          <span className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full border border-green-400/30 bg-green-400/10 text-green-400">
            {stats.reviewedToday} reviewed today
          </span>
        </div>

        {/* Loading */}
        {loading && (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="animate-pulse h-28 rounded-2xl bg-[#111827]" />
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <p className="text-red-400 text-sm">{error}</p>
        )}

        {/* Empty */}
        {!loading && !error && dueProblems.length === 0 && (
          <div className="text-center py-16">
            <p className="text-[#94A3B8] text-lg mb-4">🎉 No problems due for review. Great job!</p>
            <Link
              to="/problems"
              className="inline-block text-sm font-semibold px-5 py-2 rounded-xl"
              style={{ background: 'linear-gradient(135deg, #22D3EE, #38bdf8)', color: '#090D14' }}
            >
              Browse Problems
            </Link>
          </div>
        )}

        {/* Due problem cards */}
        {!loading && !error && dueProblems.length > 0 && (
          <div>
            {dueProblems.map(item => (
              <div
                key={item._id}
                className="rounded-2xl border border-[#26354A] p-5 bg-[#111827] mb-4"
              >
                {/* Title + difficulty */}
                <div className="flex items-center gap-3 mb-2 flex-wrap">
                  <span className="text-[#F8FAFC] font-semibold">
                    {item.problemId?.title ?? 'Unknown Problem'}
                  </span>
                  {item.problemId?.difficulty && (
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${DIFF_STYLE[item.problemId.difficulty]}`}>
                      {item.problemId.difficulty}
                    </span>
                  )}
                </div>

                {/* Tags */}
                {item.problemId?.tags?.length > 0 && (
                  <div className="flex gap-2 mb-3 flex-wrap">
                    {item.problemId.tags.map(tag => (
                      <span
                        key={tag}
                        className="text-xs bg-[#090D14] text-[#94A3B8] px-2 py-0.5 rounded-full border border-[#26354A]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Open link + rating buttons */}
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <Link
                    to={`/problems/${item.problemId?._id}`}
                    className="text-xs text-[#22D3EE] hover:underline"
                  >
                    Open Problem →
                  </Link>

                  <div className="flex gap-2 flex-wrap">
                    {RATING_BUTTONS.map(btn => (
                      <button
                        key={btn.value}
                        onClick={() => handleRate(item, btn.value)}
                        disabled={!!ratingLoading[item._id]}
                        className={`text-xs px-3 py-1.5 rounded-lg transition disabled:opacity-50 ${btn.className}`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}
