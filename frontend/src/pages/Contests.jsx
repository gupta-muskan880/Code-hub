import { Link } from 'react-router-dom'
import { Trophy, Clock, Code2, ArrowRight, ShieldCheck } from 'lucide-react'

export default function Contests() {
  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="rounded-2xl border border-nq-border bg-nq-card p-8 sm:p-10 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-nq-border bg-nq-surface text-xs font-bold text-nq-accent-text">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Coming Soon</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Weekly Timed Contests
            </h1>
            <p className="text-sm sm:text-base text-nq-muted leading-relaxed max-w-2xl">
              Live rated coding rounds, virtual contest replays, and post-contest AI complexity breakdowns are currently under active development and will launch soon.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
            {[
              {
                icon: Trophy,
                title: '90-Minute Rounds',
                desc: 'Four progressive DSA challenges scored by accuracy and finish time.',
              },
              {
                icon: ShieldCheck,
                title: 'Multi-Language Judge',
                desc: 'Submit in C++, Python, Java, or JavaScript against hidden test cases.',
              },
              {
                icon: Code2,
                title: 'Post-Contest Review',
                desc: 'Instant editorial walkthroughs and AI Mentor optimization feedback.',
              },
            ].map((item) => {
              const IconComp = item.icon
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-nq-border bg-nq-surface p-4 space-y-2"
                >
                  <IconComp className="w-4 h-4 text-nq-accent-text" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-nq-text">{item.title}</h2>
                  <p className="text-xs text-nq-muted leading-relaxed">{item.desc}</p>
                </div>
              )
            })}
          </div>

          <div className="pt-4 border-t border-nq-border flex flex-wrap items-center gap-3">
            <Link
              to="/problems"
              className="px-5 py-2.5 rounded-lg text-xs font-bold bg-[#22D3EE] text-[#0B1017] hover:bg-[#38BDF8] inline-flex items-center gap-2"
            >
              <span>Practice Problems Now</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/leaderboard"
              className="px-5 py-2.5 rounded-lg text-xs font-semibold border border-nq-border bg-nq-surface text-nq-text hover:border-nq-border-strong"
            >
              View Global Leaderboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
