import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronDown, ChevronRight, CheckCircle2, Circle,
  BookOpen, Code2, GitBranch, Layers, TreePine,
  Network, Zap, Search, RotateCcw, Database,
  ArrowUpDown, TrendingUp, Hash, Target, Trophy,
  Clock, Star, ExternalLink
} from 'lucide-react'

const ROADMAPS = [
  {
    id: 'foundations',
    title: 'DSA Foundations',
    icon: BookOpen,
    color: 'text-cyan-400',
    bg: 'bg-cyan-400/10 border-cyan-400/20',
    desc: 'Start here if you are new to DSA',
    duration: '2–3 weeks',
    topics: [
      { title: 'Time & Space Complexity', tag: 'Math', difficulty: 'Easy', desc: 'Big O, Big Theta, Big Omega notation' },
      { title: 'Arrays & Strings', tag: 'Array', difficulty: 'Easy', desc: 'Basics, traversal, in-place operations' },
      { title: 'Recursion & Backtracking', tag: 'Backtracking', difficulty: 'Medium', desc: 'Base case, recursive calls, call stack' },
      { title: 'Searching Algorithms', tag: 'Binary Search', difficulty: 'Easy', desc: 'Linear search, binary search' },
      { title: 'Sorting Algorithms', tag: 'Array', difficulty: 'Easy', desc: 'Bubble, selection, insertion, merge, quick sort' },
      { title: 'Two Pointers Technique', tag: 'Two Pointers', difficulty: 'Easy', desc: 'Opposite ends, same direction, fast-slow' },
      { title: 'Sliding Window', tag: 'Sliding Window', difficulty: 'Medium', desc: 'Fixed and variable size windows' },
    ]
  },
  {
    id: 'linear',
    title: 'Linear Data Structures',
    icon: Layers,
    color: 'text-blue-400',
    bg: 'bg-blue-400/10 border-blue-400/20',
    desc: 'Stacks, Queues, Linked Lists',
    duration: '2 weeks',
    topics: [
      { title: 'Linked List', tag: 'Linked List', difficulty: 'Easy', desc: 'Singly, doubly, circular linked lists' },
      { title: 'Stack', tag: 'Stack', difficulty: 'Easy', desc: 'Push, pop, monotonic stack patterns' },
      { title: 'Queue & Deque', tag: 'Queue', difficulty: 'Easy', desc: 'BFS queues, priority queues, deque' },
      { title: 'Hash Maps & Sets', tag: 'Hash Map', difficulty: 'Easy', desc: 'Frequency counting, grouping, two-sum patterns' },
    ]
  },
  {
    id: 'trees',
    title: 'Trees',
    icon: TreePine,
    color: 'text-green-400',
    bg: 'bg-green-400/10 border-green-400/20',
    desc: 'Binary trees, BST, advanced trees',
    duration: '3 weeks',
    topics: [
      { title: 'Binary Trees', tag: 'Tree', difficulty: 'Easy', desc: 'Traversals, height, diameter, views' },
      { title: 'Binary Search Trees', tag: 'Tree', difficulty: 'Medium', desc: 'Insert, delete, search, validation' },
      { title: 'Tree DP', tag: 'Tree', difficulty: 'Hard', desc: 'Maximum path sum, house robber III' },
      { title: 'Heaps & Priority Queue', tag: 'Heap', difficulty: 'Medium', desc: 'Min/max heap, kth largest, merge K lists' },
      { title: 'Trie', tag: 'Trie', difficulty: 'Medium', desc: 'Word search, prefix problems, autocomplete' },
      { title: 'Segment Tree', tag: 'Tree', difficulty: 'Hard', desc: 'Range queries, point updates' },
    ]
  },
  {
    id: 'graphs',
    title: 'Graphs',
    icon: Network,
    color: 'text-purple-400',
    bg: 'bg-purple-400/10 border-purple-400/20',
    desc: 'BFS, DFS, shortest paths, MST',
    duration: '3 weeks',
    topics: [
      { title: 'Graph Representation', tag: 'Graph', difficulty: 'Easy', desc: 'Adjacency matrix, list, edge list' },
      { title: 'BFS & DFS', tag: 'Graph', difficulty: 'Easy', desc: 'Grid problems, connected components, cycle detection' },
      { title: 'Topological Sort', tag: 'Graph', difficulty: 'Medium', desc: 'Course schedule, build order, Kahn\'s algorithm' },
      { title: 'Shortest Paths', tag: 'Graph', difficulty: 'Medium', desc: 'Dijkstra, Bellman-Ford, Floyd-Warshall' },
      { title: 'Union Find', tag: 'Union Find', difficulty: 'Medium', desc: 'Connected components, MST, cycle detection' },
      { title: 'Minimum Spanning Tree', tag: 'Graph', difficulty: 'Hard', desc: 'Kruskal, Prim algorithms' },
      { title: 'Advanced Graphs', tag: 'Graph', difficulty: 'Hard', desc: 'SCC, bridges, articulation points' },
    ]
  },
  {
    id: 'dp',
    title: 'Dynamic Programming',
    icon: Zap,
    color: 'text-yellow-400',
    bg: 'bg-yellow-400/10 border-yellow-400/20',
    desc: 'From 1D DP to advanced techniques',
    duration: '4 weeks',
    topics: [
      { title: '1D DP', tag: 'Dynamic Programming', difficulty: 'Easy', desc: 'Fibonacci, climbing stairs, house robber' },
      { title: '2D DP & Grid', tag: 'Dynamic Programming', difficulty: 'Medium', desc: 'Unique paths, minimum path sum, maximal square' },
      { title: 'Knapsack Patterns', tag: 'Dynamic Programming', difficulty: 'Medium', desc: '0/1 knapsack, unbounded, subset sum' },
      { title: 'String DP', tag: 'Dynamic Programming', difficulty: 'Medium', desc: 'LCS, edit distance, palindrome partition' },
      { title: 'Interval DP', tag: 'Dynamic Programming', difficulty: 'Hard', desc: 'Burst balloons, matrix chain, rod cutting' },
      { title: 'Tree DP', tag: 'Dynamic Programming', difficulty: 'Hard', desc: 'Binary lifting, rerooting technique' },
      { title: 'Bitmask DP', tag: 'Dynamic Programming', difficulty: 'Hard', desc: 'TSP, assignment problems' },
    ]
  },
  {
    id: 'advanced',
    title: 'Advanced Algorithms',
    icon: TrendingUp,
    color: 'text-orange-400',
    bg: 'bg-orange-400/10 border-orange-400/20',
    desc: 'Greedy, divide & conquer, math',
    duration: '2 weeks',
    topics: [
      { title: 'Greedy Algorithms', tag: 'Greedy', difficulty: 'Medium', desc: 'Activity selection, interval scheduling, Huffman' },
      { title: 'Divide & Conquer', tag: 'Array', difficulty: 'Medium', desc: 'Merge sort, quick select, closest pair' },
      { title: 'Bit Manipulation', tag: 'Bit Manipulation', difficulty: 'Medium', desc: 'XOR tricks, bitmasking, counting bits' },
      { title: 'Math & Number Theory', tag: 'Math', difficulty: 'Medium', desc: 'Modular arithmetic, GCD, prime sieve' },
      { title: 'String Algorithms', tag: 'String', difficulty: 'Hard', desc: 'KMP, Z-algorithm, Rabin-Karp' },
    ]
  },
  {
    id: 'interview',
    title: 'Top 75 Interview Patterns',
    icon: Trophy,
    color: 'text-red-400',
    bg: 'bg-red-400/10 border-red-400/20',
    desc: 'Must-know patterns for FAANG',
    duration: '3 weeks',
    topics: [
      { title: 'Two Sum Pattern', tag: 'Array', difficulty: 'Easy', desc: 'Hash map to find pairs and complements' },
      { title: 'Fast & Slow Pointers', tag: 'Linked List', difficulty: 'Easy', desc: 'Cycle detection, middle of list' },
      { title: 'Merge Intervals', tag: 'Array', difficulty: 'Medium', desc: 'Sort and merge overlapping intervals' },
      { title: 'Cyclic Sort', tag: 'Array', difficulty: 'Easy', desc: 'Find missing/duplicate numbers' },
      { title: 'Tree BFS', tag: 'Tree', difficulty: 'Easy', desc: 'Level order, zigzag, right side view' },
      { title: 'Subsets/Combinations', tag: 'Backtracking', difficulty: 'Medium', desc: 'Power set, permutations, combinations' },
      { title: 'Modified Binary Search', tag: 'Binary Search', difficulty: 'Medium', desc: 'Rotated arrays, peak finding, boundaries' },
      { title: 'Top K Elements', tag: 'Heap', difficulty: 'Medium', desc: 'Min/max heap for kth problems' },
      { title: 'K-way Merge', tag: 'Heap', difficulty: 'Hard', desc: 'Merge K sorted lists/arrays' },
      { title: 'Topological Sort', tag: 'Graph', difficulty: 'Medium', desc: 'Course schedule, build order' },
    ]
  },
]

const diffColor = {
  Easy: 'text-green-400 bg-green-500/10 border-green-500/20',
  Medium: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  Hard: 'text-red-400 bg-red-500/10 border-red-500/20',
}

export default function Roadmap() {
  const [expanded, setExpanded] = useState({ foundations: true })
  const [completed, setCompleted] = useState({})

  const toggle = (id) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }))
  const toggleComplete = (key) => setCompleted(prev => ({ ...prev, [key]: !prev[key] }))

  const totalTopics = ROADMAPS.reduce((sum, r) => sum + r.topics.length, 0)
  const completedCount = Object.values(completed).filter(Boolean).length
  const progress = Math.round((completedCount / totalTopics) * 100)

  return (
    <div className="pt-14 min-h-screen" style={{ backgroundColor: '#090D14' }}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">

        {/* Header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-nx-cyan mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-nx-cyan" />
            Learning Path
          </div>
          <h1 className="font-display font-bold text-3xl text-nx-text mb-2">
            DSA Roadmap
          </h1>
          <p className="text-nx-muted text-sm max-w-xl">
            A structured path from beginner to interview-ready. Follow the order, practice the linked problems, and track your progress.
          </p>
        </div>

        {/* Progress bar */}
        <div className="rounded-2xl border border-nx-border p-5 mb-8" style={{ background: '#111827' }}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-nx-text font-semibold text-sm">Your Progress</span>
            <span className="text-nx-cyan font-bold font-display">{progress}%</span>
          </div>
          <div className="h-2 bg-nx-border rounded-full overflow-hidden">
            <div
              className="h-full bg-nx-cyan rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-nx-muted text-xs mt-2">
            {completedCount} of {totalTopics} topics completed
          </p>
        </div>

        {/* Roadmap sections */}
        <div className="space-y-4">
          {ROADMAPS.map((section, si) => {
            const Icon = section.icon
            const isOpen = expanded[section.id]
            const sectionCompleted = section.topics.filter(
              (_, ti) => completed[`${section.id}-${ti}`]
            ).length

            return (
              <div
                key={section.id}
                className="rounded-2xl border border-nx-border overflow-hidden"
                style={{ background: '#111827' }}
              >
                {/* Section header */}
                <button
                  onClick={() => toggle(section.id)}
                  className="w-full flex items-center gap-4 p-5 hover:bg-white/[0.02] transition-colors text-left"
                >
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${section.bg}`}>
                    <Icon className={`w-5 h-5 ${section.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-display font-semibold text-nx-text">{section.title}</h2>
                      <span className="text-xs text-nx-muted border border-nx-border px-2 py-0.5 rounded-full">
                        {sectionCompleted}/{section.topics.length}
                      </span>
                    </div>
                    <p className="text-nx-muted text-xs mt-0.5">{section.desc} · {section.duration}</p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    {/* Mini progress */}
                    <div className="hidden sm:flex gap-1">
                      {section.topics.map((_, ti) => (
                        <div
                          key={ti}
                          className={`w-1.5 h-5 rounded-full ${completed[`${section.id}-${ti}`] ? section.color.replace('text-', 'bg-') : 'bg-nx-border'}`}
                        />
                      ))}
                    </div>
                    {isOpen
                      ? <ChevronDown className="w-4 h-4 text-nx-muted" />
                      : <ChevronRight className="w-4 h-4 text-nx-muted" />
                    }
                  </div>
                </button>

                {/* Topics list */}
                {isOpen && (
                  <div className="border-t border-nx-border">
                    {section.topics.map((topic, ti) => {
                      const key = `${section.id}-${ti}`
                      const done = completed[key]
                      return (
                        <div
                          key={ti}
                          className={`flex items-center gap-4 px-5 py-3.5 border-b border-nx-border/50 last:border-0 hover:bg-white/[0.02] transition-colors ${done ? 'opacity-60' : ''}`}
                        >
                          {/* Complete toggle */}
                          <button
                            onClick={() => toggleComplete(key)}
                            className="flex-shrink-0 transition-transform hover:scale-110"
                            aria-label="Mark complete"
                          >
                            {done
                              ? <CheckCircle2 className={`w-5 h-5 ${section.color}`} />
                              : <Circle className="w-5 h-5 text-nx-border hover:text-nx-muted transition-colors" />
                            }
                          </button>

                          {/* Topic info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`text-sm font-medium ${done ? 'line-through text-nx-muted' : 'text-nx-text'}`}>
                                {topic.title}
                              </span>
                              <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${diffColor[topic.difficulty]}`}>
                                {topic.difficulty}
                              </span>
                            </div>
                            <p className="text-nx-muted text-xs mt-0.5">{topic.desc}</p>
                          </div>

                          {/* Practice link */}
                          <Link
                            to={`/problems?tag=${encodeURIComponent(topic.tag)}`}
                            className="flex-shrink-0 flex items-center gap-1 text-xs text-nx-cyan border border-nx-cyan/30 px-3 py-1.5 rounded-lg hover:bg-nx-cyan/10 transition-colors"
                          >
                            Practice <ChevronRight className="w-3 h-3" />
                          </Link>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Footer CTA */}
        <div className="mt-10 rounded-2xl border border-nx-border p-8 text-center" style={{ background: '#111827' }}>
          <Trophy className="w-8 h-8 text-nx-cyan mx-auto mb-3" />
          <h3 className="font-display font-bold text-nx-text text-lg mb-2">Ready to practice?</h3>
          <p className="text-nx-muted text-sm mb-5">Apply what you've learned on real problems</p>
          <div className="flex gap-3 justify-center flex-wrap">
            <Link
              to="/problems"
              className="inline-flex items-center gap-2 text-sm font-semibold px-6 py-2.5 rounded-xl transition-opacity hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, #22D3EE, #38bdf8)', color: '#090D14' }}
            >
              Browse All Problems <ChevronRight className="w-4 h-4" />
            </Link>
            <Link
              to="/interview"
              className="inline-flex items-center gap-2 text-sm font-medium px-6 py-2.5 rounded-xl border border-nx-border text-nx-muted hover:text-nx-text hover:border-nx-cyan/40 transition-colors"
            >
              AI Mock Interview
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
