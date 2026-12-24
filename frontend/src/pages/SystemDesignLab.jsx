import { useEffect, useState } from 'react'
import { Layers, CheckCircle2, Circle, Plus, Trash2, ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api'
import { useAuth } from '../context/AuthContext'

const BUILDER_PALETTE = [
  'Client / Web',
  'CDN Edge',
  'API Gateway',
  'Load Balancer',
  'Auth Service',
  'Core App Service',
  'Redis Cache',
  'Message Queue',
  'Worker Pool',
  'Primary DB',
  'Read Replica',
  'Object Storage',
  'Rate Limiter',
]

export default function SystemDesignLab() {
  const { user } = useAuth()
  const [topics, setTopics] = useState([])
  const [selected, setSelected] = useState(null)
  const [completed, setCompleted] = useState([])
  const [canvasNodes, setCanvasNodes] = useState(['Client / Web', 'API Gateway', 'Core App Service', 'Primary DB'])

  useEffect(() => {
    api.get('/api/system-design/topics').then((res) => {
      const list = res.data.topics || []
      setTopics(list)
      if (list.length) setSelected(list[0])
    }).catch(() => toast.error('Failed to load system design topics'))

    if (user) {
      api.get('/api/system-design/progress').then((res) => {
        setCompleted(res.data.completedTopics || [])
      }).catch(() => {})
    }
  }, [user])

  const toggleDone = async (topicId) => {
    if (!user) {
      toast.error('Sign in to save your system design progress')
      return
    }
    try {
      const res = await api.post(`/api/system-design/progress/${topicId}/toggle`)
      setCompleted(res.data.completedTopics || [])
      toast.success('Progress saved')
    } catch {
      toast.error('Failed to update progress')
    }
  }

  return (
    <div className="min-h-screen pt-24 pb-16 px-4 sm:px-6 lg:px-8 bg-nq-bg text-nq-text">
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <Layers className="w-7 h-7 text-nq-accent" />
            System Design Lab
          </h1>
          <p className="text-sm text-nq-muted mt-1">
            11 core HLD, LLD, and distributed systems modules · {completed.length}/{topics.length} completed
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="space-y-2">
            {topics.map((t) => {
              const isDone = completed.includes(t.id)
              const isActive = selected?.id === t.id
              return (
                <button
                  key={t.id}
                  onClick={() => setSelected(t)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                    isActive ? 'border-nq-accent bg-nq-accent/10' : 'border-nq-border bg-nq-surface hover:border-nq-muted'
                  }`}
                >
                  <div>
                    <div className="text-xs text-nq-muted">{t.category}</div>
                    <div className="font-semibold text-sm">{t.title}</div>
                  </div>
                  {isDone ? <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" /> : <Circle className="w-4 h-4 text-nq-muted shrink-0" />}
                </button>
              )
            })}
          </div>

          {selected && (
            <div className="lg:col-span-2 space-y-6">
              <div className="p-6 rounded-2xl border border-nq-border bg-nq-surface space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-nq-accent">{selected.category}</span>
                    <h2 className="text-2xl font-bold mt-0.5">{selected.title}</h2>
                  </div>
                  <button
                    onClick={() => toggleDone(selected.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border ${
                      completed.includes(selected.id)
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-400'
                        : 'bg-nq-accent text-white dark:text-slate-950 border-transparent'
                    }`}
                  >
                    {completed.includes(selected.id) ? 'Completed ✓' : 'Mark Complete'}
                  </button>
                </div>

                <p className="text-sm text-nq-muted leading-relaxed">{selected.summary}</p>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-nq-muted mb-2">Reference Architecture Flow</h3>
                  <div className="flex flex-wrap items-center gap-2 p-4 rounded-xl bg-nq-bg border border-nq-border">
                    {selected.referenceFlow.map((node, i) => (
                      <div key={`${node}-${i}`} className="flex items-center gap-2">
                        <span className="px-3 py-1.5 rounded-lg bg-nq-surface border border-nq-border text-xs font-semibold">{node}</span>
                        {i < selected.referenceFlow.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-nq-accent" />}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-nq-bg border border-nq-border">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-nq-accent mb-2">Key Trade-offs</h3>
                    <ul className="space-y-1.5 text-xs text-nq-muted list-disc pl-4">
                      {selected.tradeOffs.map((item, i) => <li key={i}>{item}</li>)}
                    </ul>
                  </div>
                  <div className="p-4 rounded-xl bg-nq-bg border border-nq-border">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-nq-accent mb-2">Practice Scenario</h3>
                    <p className="text-xs text-nq-muted leading-relaxed">{selected.scenario}</p>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-nq-muted mb-2">Interview Discussion Prompts</h3>
                  <ul className="space-y-2 text-sm">
                    {selected.interviewQuestions.map((q, i) => (
                      <li key={i} className="p-3 rounded-lg bg-nq-bg border border-nq-border text-xs">{q}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Interactive Architecture Diagram Builder */}
              <div className="p-6 rounded-2xl border border-nq-border bg-nq-surface space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold">Interactive Architecture Builder</h3>
                    <p className="text-xs text-nq-muted">Click components below to compose and reorder your request pipeline.</p>
                  </div>
                  <button
                    onClick={() => setCanvasNodes([])}
                    className="text-xs px-2.5 py-1 rounded border border-nq-border text-nq-muted hover:text-rose-400"
                  >
                    Clear
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {BUILDER_PALETTE.map((comp) => (
                    <button
                      key={comp}
                      onClick={() => setCanvasNodes((prev) => [...prev, comp])}
                      className="px-2.5 py-1 rounded-lg bg-nq-bg border border-nq-border text-xs flex items-center gap-1 hover:border-nq-accent"
                    >
                      <Plus className="w-3 h-3 text-nq-accent" />
                      {comp}
                    </button>
                  ))}
                </div>

                <div className="min-h-[84px] p-4 rounded-xl bg-nq-bg border border-dashed border-nq-border flex flex-wrap items-center gap-2">
                  {canvasNodes.length === 0 ? (
                    <span className="text-xs text-nq-muted">Add building blocks above to assemble your architecture diagram.</span>
                  ) : canvasNodes.map((node, i) => (
                    <div key={`${node}-${i}`} className="flex items-center gap-2">
                      <div className="px-3 py-1.5 rounded-lg bg-nq-surface border border-nq-accent/40 text-xs font-semibold flex items-center gap-2">
                        <span>{node}</span>
                        <button
                          aria-label={`Remove ${node}`}
                          onClick={() => setCanvasNodes((prev) => prev.filter((_, idx) => idx !== i))}
                          className="text-nq-muted hover:text-rose-400"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      {i < canvasNodes.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-nq-accent" />}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
