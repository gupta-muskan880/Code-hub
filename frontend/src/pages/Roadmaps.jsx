import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Map, AlertCircle, RefreshCw, CheckCircle2 } from 'lucide-react'
import api from '../api'

const ROADMAP_PHASES = [
  {
    phase: 'Phase 1 · Foundations & Linear Patterns',
    summary: 'Build speed on indexing, frequency maps, two pointers, and logarithmic search.',
    nodes: [
      { label: 'Arrays', tag: 'Array', focus: 'Prefix sums, Kadane, two pointers' },
      { label: 'Strings', tag: 'String', focus: 'Sliding window, hashing, parsing' },
      { label: 'Binary Search', tag: 'Binary Search', focus: 'Rotated arrays & search on answer' },
      { label: 'Linked Lists', tag: 'Linked List', focus: 'Fast/slow pointers, in-place reversal' },
    ],
  },
  {
    phase: 'Phase 2 · Core Data Structures',
    summary: 'Master monotonic structures, priority queues, and hierarchical traversals.',
    nodes: [
      { label: 'Stack', tag: 'Stack', focus: 'Monotonic stack, expression evaluation' },
      { label: 'Queue', tag: 'Queue', focus: 'Sliding window deque, BFS queues' },
      { label: 'Trees', tag: 'Tree', focus: 'DFS/BFS traversals, BST & LCA' },
      { label: 'Heaps', tag: 'Heap', focus: 'Top-K elements & multi-way merge' },
    ],
  },
  {
    phase: 'Phase 3 · Optimization & Graph Algorithms',
    summary: 'Tackle state transitions, pruning, and shortest-path graph problems.',
    nodes: [
      { label: 'Greedy', tag: 'Greedy', focus: 'Interval scheduling & exchange arguments' },
      { label: 'Backtracking', tag: 'Backtracking', focus: 'Subsets, permutations, N-Queens' },
      { label: 'Graphs', tag: 'Graph', focus: 'Topological sort, Dijkstra, Union-Find' },
      { label: 'Dynamic Programming', tag: 'Dynamic Programming', focus: '1D/2D states, knapsack, bitmask DP' },
    ],
  },
]

export default function Roadmaps() {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadSummary = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/api/problems/summary')
      setSummary(res.data)
    } catch {
      setError('Unable to load roadmap counts from the backend.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSummary()
  }, [loadSummary])

  const tagCounts = summary?.tagCounts || {}

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-nq-border bg-nq-card text-xs font-semibold text-nq-accent-text mb-3">
              <Map className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Structured DSA Curriculum</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              DSA Learning Roadmaps
            </h1>
            <p className="text-sm text-nq-muted mt-2">
              Follow a progressive three-phase path mapped directly to live problems in the NexQode repository.
            </p>
          </div>
          <Link
            to="/problems"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold bg-[#22D3EE] text-[#0B1017] hover:bg-[#38BDF8] self-start md:self-auto"
          >
            <span>Open Full Problem Hub</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        {error && (
          <div className="rounded-2xl border border-nq-border bg-nq-card p-6 mb-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-sm text-nq-muted">
              <AlertCircle className="w-5 h-5 text-rose-400" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadSummary}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-nq-border bg-nq-surface"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        <div className="space-y-8">
          {ROADMAP_PHASES.map((group) => (
            <section
              key={group.phase}
              className="rounded-2xl border border-nq-border bg-nq-card p-6"
            >
              <div className="mb-5">
                <h2 className="text-lg font-extrabold text-nq-text">{group.phase}</h2>
                <p className="text-xs text-nq-muted mt-1">{group.summary}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {group.nodes.map((node) => {
                  const count = tagCounts[node.tag] ?? 0
                  return (
                    <Link
                      key={node.tag}
                      to={`/problems?tag=${encodeURIComponent(node.tag)}`}
                      className="group rounded-xl border border-nq-border bg-nq-surface hover:border-nq-border-strong hover:bg-nq-card-hover p-4 transition-colors flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-nq-text group-hover:text-nq-accent-text">
                          <CheckCircle2 className="w-3.5 h-3.5 text-nq-accent-text" aria-hidden="true" />
                          <span>{node.label}</span>
                        </span>
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded border border-nq-border bg-nq-card text-nq-text">
                          {loading ? '...' : count}
                        </span>
                      </div>
                      <p className="text-xs text-nq-muted mb-3">{node.focus}</p>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-nq-accent-text">
                        <span>Practice topic</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </span>
                    </Link>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
