import { Link } from 'react-router-dom'
import {
  BrainCircuit,
  Mic,
  Map,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Clock,
} from 'lucide-react'

export default function BentoFeatures({ summary }) {
  const diff = summary?.difficultyCounts || { Easy: 0, Medium: 0, Hard: 0 }
  const total = summary?.total || 0
  const easyPct = total ? Math.round((diff.Easy / total) * 100) : 33
  const medPct = total ? Math.round((diff.Medium / total) * 100) : 34
  const hardPct = total ? Math.max(0, 100 - easyPct - medPct) : 33

  return (
    <section aria-labelledby="bento-features-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="max-w-2xl mb-8">
        <p className="text-xs font-bold uppercase tracking-wider text-nq-accent-text mb-1.5">
          Platform Capabilities
        </p>
        <h2 id="bento-features-heading" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-nq-text">
          Built around how engineers actually prepare
        </h2>
        <p className="text-sm text-nq-muted mt-1.5">
          Every workflow connects seamlessly—from guided hints to simulated staff-level interviews and real analytics.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Card 1: AI Mentor */}
        <div className="lg:col-span-7 rounded-2xl border border-nq-border bg-nq-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="inline-flex items-center gap-2">
                <span className="w-9 h-9 rounded-lg border border-nq-border bg-nq-surface flex items-center justify-center text-nq-accent-text">
                  <BrainCircuit className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-nq-text">Adaptive AI Mentor</h3>
                  <p className="text-xs text-nq-muted">Progressive hints & complexity review without spoiling answers</p>
                </div>
              </div>
              <Link to="/problems" className="text-xs font-semibold text-nq-accent-text hover:underline inline-flex items-center gap-1 shrink-0">
                <span>Try in Practice</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="nq-code-surface rounded-xl border border-[#263342] p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between text-slate-400">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#22D3EE]">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hint Level 1 · Intuition</span>
                </span>
                <span className="font-mono text-[11px] text-slate-500">Gemini + Groq</span>
              </div>
              <p className="text-slate-200 leading-relaxed">
                Instead of scanning every pair in O(n²), track values you have already visited so each lookup finishes in constant time.
              </p>
              <div className="flex flex-wrap gap-2 pt-1 font-mono text-[11px]">
                <span className="px-2 py-0.5 rounded bg-[#111923] border border-[#263342] text-emerald-400">
                  Time Audit: O(n)
                </span>
                <span className="px-2 py-0.5 rounded bg-[#111923] border border-[#263342] text-cyan-300">
                  Edge Cases: Duplicates, Negatives
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Interview Practice */}
        <div className="lg:col-span-5 rounded-2xl border border-nq-border bg-nq-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="inline-flex items-center gap-2">
                <span className="w-9 h-9 rounded-lg border border-nq-border bg-nq-surface flex items-center justify-center text-nq-accent-text">
                  <Mic className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-nq-text">Interview Practice</h3>
                  <p className="text-xs text-nq-muted">Voice & text sessions with structured rubric feedback</p>
                </div>
              </div>
              <Link to="/interview" className="text-xs font-semibold text-nq-accent-text hover:underline inline-flex items-center gap-1 shrink-0">
                <span>Launch</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            <ol className="space-y-2 text-xs">
              {[
                { step: '01', title: 'Clarify constraints & edge cases', status: 'Active' },
                { step: '02', title: 'Explain optimal approach & Big-O', status: 'Gate' },
                { step: '03', title: 'Implement in Monaco & receive radar report', status: 'Evaluate' },
              ].map((item) => (
                <li
                  key={item.step}
                  className="flex items-center justify-between gap-3 rounded-lg border border-nq-border bg-nq-surface px-3 py-2"
                >
                  <span className="flex items-center gap-2.5 text-nq-text font-medium">
                    <span className="font-mono text-[11px] font-bold text-nq-accent-text">{item.step}</span>
                    <span>{item.title}</span>
                  </span>
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-nq-card border border-nq-border text-nq-muted">
                    {item.status}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Card 3: Learning Roadmaps */}
        <div className="lg:col-span-5 rounded-2xl border border-nq-border bg-nq-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="inline-flex items-center gap-2">
                <span className="w-9 h-9 rounded-lg border border-nq-border bg-nq-surface flex items-center justify-center text-nq-accent-text">
                  <Map className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-nq-text">Learning Roadmaps</h3>
                  <p className="text-xs text-nq-muted">Sequenced tracks from fundamentals to DP & Graphs</p>
                </div>
              </div>
              <Link to="/roadmaps" className="text-xs font-semibold text-nq-accent-text hover:underline inline-flex items-center gap-1 shrink-0">
                <span>Explore</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="space-y-2 text-xs">
              {[
                { phase: 'Phase 1 · Foundations', detail: 'Arrays, Strings, Hashing, Binary Search' },
                { phase: 'Phase 2 · Core Structures', detail: 'Linked Lists, Stacks, Queues, Trees, Heaps' },
                { phase: 'Phase 3 · Mastery', detail: 'Graphs, Backtracking, Greedy, Dynamic Programming' },
              ].map((track) => (
                <div
                  key={track.phase}
                  className="rounded-lg border border-nq-border bg-nq-surface px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold text-nq-text">{track.phase}</p>
                    <p className="text-[11px] text-nq-muted">{track.detail}</p>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-nq-accent-text shrink-0" aria-hidden="true" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Card 4: Progress Analytics */}
        <div className="lg:col-span-7 rounded-2xl border border-nq-border bg-nq-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="inline-flex items-center gap-2">
                <span className="w-9 h-9 rounded-lg border border-nq-border bg-nq-surface flex items-center justify-center text-nq-accent-text">
                  <BarChart3 className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-nq-text">Progress Analytics</h3>
                  <p className="text-xs text-nq-muted">Track solved velocity, language mix, and difficulty coverage</p>
                </div>
              </div>
              <Link to="/analytics" className="text-xs font-semibold text-nq-accent-text hover:underline inline-flex items-center gap-1 shrink-0">
                <span>Open Analytics</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="rounded-xl border border-nq-border bg-nq-surface p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-nq-text">Repository Difficulty Coverage</span>
                <span className="font-mono text-nq-muted inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  <span>{total > 0 ? `${total} indexed problems` : 'Live database'}</span>
                </span>
              </div>

              {/* Segmented Bar */}
              <div className="h-2.5 w-full rounded-full overflow-hidden bg-nq-card flex">
                <div style={{ width: `${easyPct}%` }} className="bg-emerald-600 dark:bg-emerald-400 h-full" />
                <div style={{ width: `${medPct}%` }} className="bg-amber-600 dark:bg-amber-400 h-full" />
                <div style={{ width: `${hardPct}%` }} className="bg-rose-600 dark:bg-rose-400 h-full" />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 dark:bg-nq-card dark:border-nq-border px-3 py-2">
                  <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-400 block">Easy</span>
                  <span className="font-mono font-bold text-nq-text">{diff.Easy}</span>
                </div>
                <div className="rounded-lg bg-amber-50 border border-amber-200 dark:bg-nq-card dark:border-nq-border px-3 py-2">
                  <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-400 block">Medium</span>
                  <span className="font-mono font-bold text-nq-text">{diff.Medium}</span>
                </div>
                <div className="rounded-lg bg-rose-50 border border-rose-200 dark:bg-nq-card dark:border-nq-border px-3 py-2">
                  <span className="text-[11px] font-semibold text-rose-800 dark:text-rose-400 block">Hard</span>
                  <span className="font-mono font-bold text-nq-text">{diff.Hard}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
