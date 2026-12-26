import { Link } from 'react-router-dom'
import {
  Boxes,
  Type,
  Link2,
  Layers,
  ListOrdered,
  GitFork,
  Share2,
  Cpu,
  Compass,
  GitBranch,
  Search,
  Pyramid,
  ArrowRight,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'

export const DSA_TOPICS = [
  { label: 'Arrays', tag: 'Array', icon: Boxes, summary: 'Two pointers, sliding window, prefix sums' },
  { label: 'Strings', tag: 'String', icon: Type, summary: 'Pattern matching, palindromes, hashing' },
  { label: 'Linked Lists', tag: 'Linked List', icon: Link2, summary: 'Reversal, cycle detection, merge' },
  { label: 'Stack', tag: 'Stack', icon: Layers, summary: 'Monotonic stacks, expression parsing' },
  { label: 'Queue', tag: 'Queue', icon: ListOrdered, summary: 'Sliding window deque, BFS queues' },
  { label: 'Trees', tag: 'Tree', icon: GitFork, summary: 'Traversals, BST, LCA & serialization' },
  { label: 'Graphs', tag: 'Graph', icon: Share2, summary: 'BFS/DFS, Dijkstra, topological sort' },
  { label: 'Dynamic Programming', tag: 'Dynamic Programming', icon: Cpu, summary: '1D/2D states, knapsack, memoization' },
  { label: 'Greedy', tag: 'Greedy', icon: Compass, summary: 'Intervals, scheduling, optimal choices' },
  { label: 'Backtracking', tag: 'Backtracking', icon: GitBranch, summary: 'Subsets, permutations, constraint search' },
  { label: 'Binary Search', tag: 'Binary Search', icon: Search, summary: 'Sorted arrays & search on answer' },
  { label: 'Heaps', tag: 'Heap', icon: Pyramid, summary: 'Top-K elements, priority queues' },
]

export default function TopicExplorer({ tagCounts = {}, loading = false, error = null, onRetry }) {
  return (
    <section aria-labelledby="topic-explorer-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-nq-accent-text mb-1.5">
            DSA Topic Explorer
          </p>
          <h2 id="topic-explorer-heading" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-nq-text">
            Master core patterns with live problem counts
          </h2>
        </div>
        <Link
          to="/roadmaps"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-nq-accent-text hover:underline shrink-0"
        >
          <span>View structured roadmaps</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {error ? (
        <div className="rounded-2xl border border-nq-border bg-nq-card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-nq-muted">
            <AlertCircle className="w-5 h-5 text-rose-700 dark:text-rose-400 shrink-0" aria-hidden="true" />
            <span>Unable to load topic counts from the server.</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-nq-border dark:bg-nq-surface dark:text-nq-text dark:hover:border-nq-border-strong"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5" aria-busy="true">
          {DSA_TOPICS.map((t) => (
            <div
              key={t.label}
              className="rounded-xl border border-nq-border bg-nq-card p-4 animate-pulse h-[104px]"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-lg bg-nq-surface" />
                <div className="w-10 h-5 rounded bg-nq-surface" />
              </div>
              <div className="h-4 w-24 rounded bg-nq-surface mb-2" />
              <div className="h-3 w-32 rounded bg-nq-surface" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {DSA_TOPICS.map((topic) => {
            const IconComp = topic.icon
            const count = tagCounts[topic.tag] ?? 0
            return (
              <Link
                key={topic.label}
                to={`/problems?tag=${encodeURIComponent(topic.tag)}`}
                className="group rounded-xl border border-slate-200 bg-nq-card shadow-sm hover:bg-nq-card-hover hover:border-slate-300 dark:border-nq-border dark:shadow-none dark:hover:border-nq-border-strong p-4 transition-colors flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 dark:border-nq-border dark:bg-nq-surface flex items-center justify-center text-nq-accent-text group-hover:border-cyan-700/50 dark:group-hover:border-[#22D3EE]/50 transition-colors">
                    <IconComp className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md border border-nq-border bg-nq-surface text-nq-text">
                    {count}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-nq-text group-hover:text-nq-accent-text transition-colors flex items-center justify-between gap-1">
                    <span className="truncate">{topic.label}</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                      aria-hidden="true"
                    />
                  </h3>
                  <p className="text-xs text-nq-muted mt-1 line-clamp-1">{topic.summary}</p>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}
