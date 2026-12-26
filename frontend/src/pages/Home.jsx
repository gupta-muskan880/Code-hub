import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Mic, Terminal, ShieldCheck, Layers } from 'lucide-react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import HeroCodePreview from '../components/HeroCodePreview'
import TopicExplorer from '../components/TopicExplorer'
import PopularProblemsSection from '../components/PopularProblemsSection'
import BentoFeatures from '../components/BentoFeatures'

export default function Home() {
  const { token } = useAuth()
  const [summary, setSummary] = useState(null)
  const [solvedIds, setSolvedIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchHomeData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/api/problems/summary')
      setSummary(res.data)
    } catch (err) {
      console.error('Failed to fetch problem summary:', err)
      setError('Could not load live problem data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchHomeData()
  }, [fetchHomeData])

  useEffect(() => {
    if (!token) {
      setSolvedIds([])
      return
    }
    api
      .get('/user/stats')
      .then((res) => setSolvedIds(res.data?.solvedProblems || []))
      .catch(() => setSolvedIds([]))
  }, [token])

  const totalProblems = summary?.total ?? null
  const totalTopics = summary?.tagCounts ? Object.keys(summary.tagCounts).length : null
  const totalSources = summary?.sourceCounts ? Object.keys(summary.sourceCounts).length : null

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      {/* ── Hero Section ── */}
      <section className="relative border-b border-nq-border overflow-hidden">
        <div className="nq-grid-bg absolute inset-0 opacity-40 pointer-events-none" aria-hidden="true" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
            {/* Left Column */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-nq-border bg-nq-card text-xs font-semibold text-nq-accent-text">
                <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>AI-Powered DSA &amp; Technical Interview Workspace</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-extrabold tracking-tight leading-[1.12] text-nq-text">
                Think deeper. Code smarter.{' '}
                <span className="text-nq-accent-text">Get interview-ready.</span>
              </h1>

              <p className="text-sm sm:text-base leading-relaxed text-nq-muted max-w-xl">
                Practice curated data structures and algorithms in C++, Python, Java, and JavaScript, get real-time AI complexity guidance, and rehearse with realistic mock technical interviews.
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/problems"
                  className="px-5 py-3 rounded-lg bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] font-bold text-sm dark:hover:bg-[#38BDF8] transition-colors inline-flex items-center gap-2"
                >
                  <span>Start Practicing</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                <Link
                  to="/interview"
                  className="px-5 py-3 rounded-lg font-semibold text-sm border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 dark:border-nq-border dark:bg-nq-card dark:text-nq-text dark:hover:border-nq-border-strong dark:hover:bg-nq-card-hover transition-colors inline-flex items-center gap-2"
                >
                  <Mic className="w-4 h-4 text-nq-accent-text" aria-hidden="true" />
                  <span>AI Mock Interview</span>
                </Link>
              </div>

              {/* Real Database-Driven Platform Summary */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-3 max-w-lg">
                <div className="rounded-xl border border-nq-border bg-nq-card px-3 sm:px-3.5 py-2.5">
                  <p className="font-mono text-lg font-bold text-nq-text">
                    {loading ? '—' : totalProblems !== null ? totalProblems : '0'}
                  </p>
                  <p className="text-[11px] text-nq-muted flex items-center gap-1 mt-0.5">
                    <Layers className="w-3 h-3 text-nq-accent-text shrink-0" aria-hidden="true" />
                    <span>Problems</span>
                  </p>
                </div>

                <div className="rounded-xl border border-nq-border bg-nq-card px-3 sm:px-3.5 py-2.5">
                  <p className="font-mono text-lg font-bold text-nq-text">
                    {loading ? '—' : totalTopics !== null ? totalTopics : '0'}
                  </p>
                  <p className="text-[11px] text-nq-muted flex items-center gap-1 mt-0.5">
                    <ShieldCheck className="w-3 h-3 text-nq-accent-text shrink-0" aria-hidden="true" />
                    <span>Topics</span>
                  </p>
                </div>

                <div className="rounded-xl border border-nq-border bg-nq-card px-3 sm:px-3.5 py-2.5">
                  <p className="font-mono text-lg font-bold text-nq-text">
                    {loading ? '—' : totalSources !== null ? totalSources : '4'}
                  </p>
                  <p className="text-[11px] text-nq-muted mt-0.5">Sources</p>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Code Editor Demo */}
            <div className="lg:col-span-6">
              <HeroCodePreview />
            </div>
          </div>
        </div>
      </section>

      {/* ── DSA Topic Explorer (12 Topics with Real Backend Counts) ── */}
      <TopicExplorer
        tagCounts={summary?.tagCounts || {}}
        loading={loading}
        error={error}
        onRetry={fetchHomeData}
      />

      {/* ── Popular Interview Problems ── */}
      <PopularProblemsSection
        problems={summary?.popularProblems || []}
        solvedIds={solvedIds}
        isAuthenticated={Boolean(token)}
        loading={loading}
        error={error}
        onRetry={fetchHomeData}
      />

      {/* ── Compact Feature Bento Grid ── */}
      <BentoFeatures summary={summary} />

      {/* ── Compact Call To Action ── */}
      <section aria-labelledby="cta-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14">
        <div className="rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none px-6 py-9 sm:px-10 sm:py-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl space-y-2">
            <h2 id="cta-heading" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-nq-text">
              Start building real interview confidence today
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Create a free account to track solved problems, save notes, earn milestone badges, and unlock AI interview feedback.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/signup"
              className="px-5 py-3 rounded-lg bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] font-bold text-sm dark:hover:bg-[#38BDF8] transition-colors inline-flex items-center gap-2"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/problems"
              className="px-5 py-3 rounded-lg font-semibold text-sm border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 dark:border-nq-border dark:bg-nq-surface dark:text-nq-text dark:hover:border-nq-border-strong transition-colors"
            >
              Browse Problems
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
