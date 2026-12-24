import { useState, useEffect } from 'react'
import { Map, CheckCircle2, Circle, Sparkles, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api'
import { useAuth } from '../context/AuthContext'

export default function Roadmaps() {
  const { user } = useAuth()
  const [roadmaps, setRoadmaps] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [progress, setProgress] = useState({})

  useEffect(() => {
    api.get('/api/roadmaps').then((res) => {
      const list = res.data?.roadmaps || []
      setRoadmaps(list)
      if (list[0]) setSelectedId(list[0].id)
    }).catch(() => toast.error('Failed to load roadmaps'))

    if (user) {
      api.get('/api/roadmaps/progress/me').then((res) => {
        setProgress(res.data?.progress || {})
      }).catch(() => {})
    }
  }, [user])

  const selected = roadmaps.find((r) => r.id === selectedId) || roadmaps[0]
  const doneSet = new Set(progress[selected?.id]?.completedTopics || [])
  const totalTopics = (selected?.phases || []).reduce((acc, p) => acc + p.topics.length, 0)
  const pct = totalTopics > 0 ? Math.round((doneSet.size / totalTopics) * 100) : 0

  const toggleTopic = async (topic) => {
    if (!user) return toast.error('Sign in to save roadmap progress')
    try {
      const res = await api.post(`/api/roadmaps/${selected.id}/toggle`, { topic })
      setProgress((prev) => ({ ...prev, [selected.id]: res.data.progress }))
    } catch {
      toast.error('Failed to save progress')
    }
  }

  return (
    <div className="min-h-screen pt-24 pb-16 px-4 sm:px-6 lg:px-8 bg-nq-bg text-nq-text">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <Map className="w-7 h-7 text-cyan-700 dark:text-[#22D3EE]" />
            Company-Wise Prep & Role Roadmaps
          </h1>
          <p className="text-sm text-nq-muted mt-1">
            7 curated learning tracks inspired by public interview patterns. Progress persists to your account.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {roadmaps.map((r) => (
            <button
              key={r.id}
              onClick={() => setSelectedId(r.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                selected?.id === r.id
                  ? 'border-cyan-700 bg-cyan-50 text-cyan-800 dark:border-[#22D3EE] dark:bg-[#22D3EE]/15 dark:text-[#22D3EE]'
                  : 'border-slate-200 bg-nq-card text-slate-700 hover:bg-slate-50 dark:border-nq-border dark:text-nq-muted dark:hover:text-nq-text'
              }`}
            >
              {r.title}
            </button>
          ))}
        </div>

        {selected && (
          <div className="space-y-5">
            <div className="p-5 rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-cyan-700 dark:text-[#22D3EE]">{selected.category}</div>
                <h2 className="text-xl font-bold mt-0.5">{selected.title}</h2>
                <p className="text-xs text-nq-muted mt-1 inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" /> {selected.label}
                </p>
              </div>
              <div className="text-right min-w-[140px]">
                <div className="text-2xl font-black text-cyan-700 dark:text-[#22D3EE]">{pct}%</div>
                <div className="text-xs text-nq-muted">{doneSet.size}/{totalTopics} topics completed</div>
                <div className="h-2 rounded-full bg-nq-bg mt-2 overflow-hidden border border-nq-border">
                  <div className="h-full bg-cyan-700 dark:bg-[#22D3EE] transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              {selected.phases.map((phase, pi) => (
                <div key={phase.name} className="p-5 rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none space-y-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-nq-muted">Phase {pi + 1}</span>
                    <h3 className="font-bold text-base">{phase.name}</h3>
                  </div>
                  <div className="space-y-2">
                    {phase.topics.map((topic) => {
                      const done = doneSet.has(topic)
                      return (
                        <button
                          key={topic}
                          onClick={() => toggleTopic(topic)}
                          className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors ${
                            done
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300'
                              : 'border-slate-200 bg-nq-bg hover:border-cyan-700/50 dark:border-nq-border dark:hover:border-[#22D3EE]/50'
                          }`}
                        >
                          <span className="font-medium">{topic}</span>
                          {done ? <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" /> : <Circle className="w-4 h-4 text-nq-muted shrink-0" />}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <Link to="/problems" className="px-4 py-2 rounded-lg bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] text-xs font-bold inline-flex items-center gap-1.5">
                Practice DSA <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link to="/assessments" className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:border-cyan-700 dark:border-nq-border dark:bg-nq-card dark:text-nq-text text-xs font-semibold inline-flex items-center gap-1.5 dark:hover:border-[#22D3EE]">
                Take Placement Mock <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link to="/system-design" className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:border-cyan-700 dark:border-nq-border dark:bg-nq-card dark:text-nq-text text-xs font-semibold inline-flex items-center gap-1.5 dark:hover:border-[#22D3EE]">
                System Design Lab <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
