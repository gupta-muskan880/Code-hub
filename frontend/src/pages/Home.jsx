import { Link } from 'react-router-dom'
import { Suspense, lazy } from 'react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import CompanyLogos from '../components/home/CompanyLogos'
import SectionLabel from '../components/ui/SectionLabel'
import Badge from '../components/ui/Badge'
import {
  ChevronRight,
  BookOpen,
  BrainCircuit,
  BarChart3,
  Mic,
  CalendarDays,
  Gauge,
  RefreshCw,
  Map,
} from 'lucide-react'

const HeroCodeWindow = lazy(() => import('../components/home/HeroCodeWindow'))

const TOPICS = [
  { label: 'Arrays', tag: 'Array' },
  { label: 'Trees', tag: 'Tree' },
  { label: 'Graphs', tag: 'Graph' },
  { label: 'Dynamic Programming', tag: 'Dynamic Programming' },
  { label: 'Binary Search', tag: 'Binary Search' },
]

const STATS = [
  { value: '500+', label: 'Problems' },
  { value: '4', label: 'Languages' },
  { value: 'AI', label: 'Powered Hints' },
  { value: 'Free', label: 'To Use' },
]

const BENTO = [
  {
    id: 'library',
    icon: BookOpen,
    title: 'DSA Problem Library',
    desc: '500+ curated problems across arrays, trees, graphs and more. Filter by topic, difficulty or company pattern.',
    span: 'md:col-span-2',
    mini: (
      <div className="flex gap-1.5 mt-3 flex-wrap">
        {['Easy','Medium','Hard'].map(d => (
          <span key={d} className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${
            d==='Easy' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
            d==='Medium' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' :
            'bg-red-500/10 text-red-400 border-red-500/20'
          }`}>{d}</span>
        ))}
      </div>
    ),
  },
  {
    id: 'ai',
    icon: BrainCircuit,
    title: 'AI Coding Mentor',
    desc: 'Get progressive hints, complexity analysis, dry-run explanations and code review — without spoiling the solution.',
    span: 'md:col-span-2 md:row-span-2',
    mini: (
      <div className="mt-3 rounded-xl border border-nx-indigo/20 bg-[#090D14] px-3 py-2.5 flex items-start gap-2">
        <BrainCircuit className="w-4 h-4 text-nx-indigo mt-0.5 flex-shrink-0" />
        <p className="text-xs text-nx-muted leading-relaxed">
          Try using a <span className="text-nx-cyan font-semibold">Hash Map</span> for <span className="text-nx-cyan font-semibold">O(n)</span> time — store seen numbers as you iterate.
        </p>
      </div>
    ),
  },
  {
    id: 'analytics',
    icon: BarChart3,
    title: 'Skill Analytics',
    desc: 'Track your weak and strong topics with visual breakdowns.',
    span: '',
    mini: (
      <div className="mt-3 flex flex-col gap-1">
        {[['Arrays','85%'],['Trees','62%'],['Graphs','40%']].map(([t,p]) => (
          <div key={t} className="flex items-center gap-2">
            <span className="text-[11px] text-nx-muted w-16 shrink-0">{t}</span>
            <div className="flex-1 h-1.5 bg-nx-border rounded-full overflow-hidden">
              <div className="h-full bg-nx-cyan rounded-full" style={{width:p}} />
            </div>
          </div>
        ))}
      </div>
    ),
  },
  {
    id: 'interview',
    icon: Mic,
    title: 'AI Mock Interview',
    desc: 'Voice-enabled mock interviews with structured feedback.',
    span: '',
    mini: (
      <div className="mt-3 inline-flex items-center gap-1.5 bg-nx-indigo/10 border border-nx-indigo/20 text-nx-indigo text-xs px-2.5 py-1 rounded-full">
        <Mic className="w-3 h-3" /> Live interview
      </div>
    ),
  },
  {
    id: 'daily',
    icon: CalendarDays,
    title: 'Daily Challenge',
    desc: 'A fresh problem every day to keep your streak alive.',
    span: '',
    mini: (
      <div className="mt-3 inline-flex items-center gap-1.5 bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs px-2.5 py-1 rounded-full">
        🔥 7-day streak
      </div>
    ),
  },
  {
    id: 'complexity',
    icon: Gauge,
    title: 'Complexity Analyzer',
    desc: 'Instant O(n) time and space analysis on your solutions.',
    span: '',
    mini: null,
  },
  {
    id: 'revision',
    icon: RefreshCw,
    title: 'Smart Revision',
    desc: 'Spaced repetition reminds you to revisit problems before you forget them.',
    span: 'md:col-span-2',
    mini: (
      <div className="mt-3 flex gap-1">
        {[...Array(7)].map((_,i) => (
          <div key={i} className={`flex-1 h-1.5 rounded-full ${
            i < 4 ? 'bg-nx-cyan' : 'bg-nx-border'
          }`} />
        ))}
      </div>
    ),
  },
  {
    id: 'roadmap',
    icon: Map,
    title: 'Learning Roadmaps',
    desc: 'Structured paths from DSA Foundations to Top 75 Interview Patterns.',
    span: 'md:col-span-2',
    mini: null,
  },
]

export default function Home() {
  const { dark } = useTheme()
  const { user } = useAuth()

  return (
    <div style={{backgroundColor: '#090D14', minHeight: '100vh'}}>

      {/* ── Hero ── */}
      <section className="min-h-screen flex items-center relative overflow-hidden pt-16">
        {/* Background decorations */}
        <div
          className="absolute top-1/4 left-1/4 w-[600px] h-[600px] rounded-full pointer-events-none"
          style={{background: 'radial-gradient(circle, rgba(34,211,238,0.05) 0%, transparent 70%)'}}
        />
        <div
          className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full pointer-events-none"
          style={{background: 'radial-gradient(circle, rgba(99,102,241,0.05) 0%, transparent 70%)'}}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center py-16">

          {/* Left column */}
          <div>
            <SectionLabel>AI-Powered Coding Workspace</SectionLabel>

            <h1
              className="font-display font-bold mb-6 text-nx-text"
              style={{fontSize: 'clamp(2.2rem, 5vw, 3.5rem)', lineHeight: '1.15'}}
            >
              Think deeper.<br />
              <span style={{background: 'linear-gradient(135deg, #22D3EE, #38bdf8)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',}}>Code smarter.</span><br />
              Get interview-ready.
            </h1>

            <p
              className="text-nx-muted text-base leading-relaxed mb-8"
              style={{maxWidth: '520px'}}
            >
              NexQode combines an intelligent AI mentor, real DSA problems, and mock interviews
              to help you go from beginner to interview-ready — at your own pace.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3 mb-8">
              <Link
                to="/problems"
                className="inline-flex items-center gap-2 text-sm font-semibold px-6 py-3 rounded-xl transition-opacity hover:opacity-90"
                style={{background: 'linear-gradient(135deg, #22D3EE, #38bdf8)',
                  color: '#090D14',}}
              >
                Start Practicing <ChevronRight className="w-4 h-4" />
              </Link>
              <button
                onClick={e => e.preventDefault()}
                className="inline-flex items-center gap-2 text-sm font-medium px-6 py-3 rounded-xl border border-nx-border text-nx-muted hover:border-nx-cyan/40 hover:text-nx-text transition-colors"
              >
                Explore Roadmap
                <Badge variant="info">Soon</Badge>
              </button>
            </div>

            {/* Topic pills */}
            <div className="flex flex-wrap gap-2">
              {TOPICS.map(t => (
                <Link
                  key={t.tag}
                  to={`/problems?tag=${t.tag}`}
                  className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-full border border-nx-border text-nx-muted hover:border-nx-cyan/40 hover:text-nx-cyan transition-colors"
                >
                  {t.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Right column: code editor */}
          <div className="relative">
            <div
              className="rounded-2xl border border-nx-border overflow-hidden"
              style={{background: 'rgba(17,24,39,0.6)', backdropFilter: 'blur(12px)'}}
            >
              <Suspense fallback={
                <div
                  className="h-[400px] flex items-center justify-center animate-pulse"
                  style={{background: '#111827'}}
                >
                  <span className="text-nx-muted text-sm">Loading editor...</span>
                </div>
              }>
                <HeroCodeWindow />
              </Suspense>
            </div>
            <p className="text-center text-nx-muted text-xs mt-2">
              Demo — not real code execution
            </p>
          </div>
        </div>
      </section>

      {/* ── Stats strip ── */}
      <div
        className="border-y border-nx-border"
        style={{background: 'rgba(17,24,39,0.5)'}}
      >
        <div className="max-w-4xl mx-auto px-6 py-6 flex flex-wrap justify-center items-center gap-0">
          {STATS.map((s, i) => (
            <div key={s.label} className="flex items-center">
              <div className="text-center px-8 py-1">
                <div className="font-display font-bold text-nx-cyan text-2xl">{s.value}</div>
                <div className="text-nx-muted text-xs uppercase tracking-wider mt-0.5">{s.label}</div>
              </div>
              {i < STATS.length - 1 && (
                <div className="h-8 w-px" style={{background: '#26354A'}} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── Company logos strip ── */}
      <section
        className="border-b border-nx-border py-8"
        style={{background: '#090D14'}}
      >
        <div className="max-w-5xl mx-auto px-6">
          <p className="text-center text-xs uppercase tracking-widest mb-6 text-nx-muted">
            Problems asked at top companies
          </p>
          <CompanyLogos />
        </div>
      </section>

      {/* ── Bento Grid ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-24">
        <div className="text-center mb-14">
          <SectionLabel className="justify-center">Platform Features</SectionLabel>
          <h2
            className="font-display font-bold text-nx-text"
            style={{fontSize: 'clamp(1.8rem, 4vw, 2.5rem)'}}
          >
            Everything you need to{' '}
            <span style={{background: 'linear-gradient(135deg, #22D3EE, #6366F1)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',}}>succeed</span>
          </h2>
          <p className="text-nx-muted mt-3 max-w-md mx-auto text-sm">
            Built for developers who want to crack FAANG interviews
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {BENTO.map(card => {
            const Icon = card.icon
            return (
              <div
                key={card.id}
                className={`rounded-2xl border border-nx-border p-5 flex flex-col hover:border-nx-cyan/30 transition-colors ${
                  card.span
                }`}
                style={{background: 'rgba(17,24,39,0.8)', backdropFilter: 'blur(8px)'}}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center mb-3 flex-shrink-0"
                  style={{background: 'rgba(34,211,238,0.08)', border: '1px solid rgba(34,211,238,0.15)'}}
                >
                  <Icon className="w-4 h-4 text-nx-cyan" />
                </div>
                <h3 className="font-display font-semibold text-nx-text text-sm">{card.title}</h3>
                <p className="text-nx-muted text-xs mt-1 leading-relaxed flex-1">{card.desc}</p>
                {card.mini}
              </div>
            )
          })}
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-24">
        <div
          className="relative rounded-3xl border border-nx-border p-12 text-center overflow-hidden"
          style={{background: 'rgba(17,24,39,0.8)'}}
        >
          <div
            className="absolute inset-0 rounded-3xl pointer-events-none"
            style={{background: 'radial-gradient(ellipse at center, rgba(34,211,238,0.06) 0%, transparent 70%)'}}
          />
          <div className="relative z-10">
            <h2 className="font-display font-bold text-nx-text text-3xl mb-3">
              Ready to crack your dream job?
            </h2>
            <p className="text-nx-muted mb-8 max-w-md mx-auto text-sm">
              Practice real DSA problems, get AI-powered feedback, and ace your next technical interview.
            </p>
            <Link
              to="/signup"
              className="inline-flex items-center gap-2 font-semibold text-sm px-10 py-3.5 rounded-xl transition-opacity hover:opacity-90"
              style={{background: 'linear-gradient(135deg, #22D3EE, #38bdf8)',
                color: '#090D14',}}
            >
              Get Started Free <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
