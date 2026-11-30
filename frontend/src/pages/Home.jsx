import { Link } from 'react-router-dom'
import { useEffect, useState, lazy, Suspense } from 'react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import CompanyLogos from '../components/home/CompanyLogos'

const HeroCodeWindow = lazy(() => import('../components/home/HeroCodeWindow'))

const topics = [
  { icon: '📦', label: 'Arrays', tag: 'Array' },
  { icon: '🔗', label: 'Linked List', tag: 'Linked List' },
  { icon: '🌳', label: 'Trees', tag: 'Tree' },
  { icon: '📊', label: 'Graphs', tag: 'Graph' },
  { icon: '💡', label: 'Dynamic Programming', tag: 'Dynamic Programming' },
  { icon: '🔍', label: 'Binary Search', tag: 'Binary Search' },
  { icon: '📚', label: 'Stack & Queue', tag: 'Stack' },
  { icon: '🧮', label: 'Math', tag: 'Math' },
]

export default function Home() {
  const { dark } = useTheme()
  const { user } = useAuth()
  const [typed, setTyped] = useState('')
  const fullText = 'Practice Coding, Crack Interviews'

  useEffect(() => {
    let i = 0
    const interval = setInterval(() => {
      if (i <= fullText.length) { setTyped(fullText.slice(0, i)); i++ }
      else clearInterval(interval)
    }, 60)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className={`pt-14 ${dark ? 'bg-[#0d1117]' : 'bg-[#f0f4f8]'}`}>

      {/* ── Hero ── */}
      <section className="min-h-[92vh] flex items-center relative overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-cyan-500/8 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-purple-500/8 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6 w-full grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left */}
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-400 bg-cyan-400/10 border border-cyan-400/20 px-3 py-1.5 rounded-full mb-6">
              🚀 NexQode — AI-Powered DSA Learning Platform
            </span>

            <h1 className={`text-5xl md:text-6xl font-black leading-tight mb-6 min-h-[150px] ${dark ? 'text-white' : 'text-gray-900'}`}>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500">
                {typed}
              </span>
              <span className="animate-pulse text-cyan-400">|</span>
            </h1>

            {/* Subtitle */}
            <p className={`text-lg mb-8 leading-relaxed max-w-lg ${dark ? 'text-gray-400' : 'text-gray-700'}`}>
              Master Data Structures & Algorithms with AI-guided learning, real interview problems, and instant feedback.
            </p>

            {/* CTA Buttons */}
            <div className="flex items-center gap-4 mb-10">
              <Link to="/problems"
                className="bg-gradient-to-r from-cyan-400 to-blue-500 text-black font-bold px-8 py-3.5 rounded-xl hover:opacity-90 transition shadow-lg shadow-cyan-400/25 text-sm">
                Start Solving →
              </Link>
              {user ? (
                <Link to="/dashboard"
                  className={`font-medium px-8 py-3.5 rounded-xl transition text-sm border ${
                    dark
                      ? 'border-gray-700 text-white hover:border-cyan-400/50 hover:text-cyan-400'
                      : 'border-gray-400 text-gray-800 hover:border-cyan-500 hover:text-cyan-600 bg-white/60'
                  }`}>
                  View Dashboard
                </Link>
              ) : (
                <Link to="/signup"
                  className={`font-medium px-8 py-3.5 rounded-xl transition text-sm border ${
                    dark
                      ? 'border-gray-700 text-white hover:border-cyan-400/50 hover:text-cyan-400'
                      : 'border-gray-400 text-gray-800 hover:border-cyan-500 hover:text-cyan-600 bg-white/60'
                  }`}>
                  Create Account
                </Link>
              )}
            </div>

            {/* Topic pills — clickable links to filtered problems */}
            <div className="flex flex-wrap gap-2">
              {topics.map(t => (
                <Link
                  key={t.label}
                  to={`/problems?tag=${t.tag}`}
                  className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition hover:border-cyan-400/60 hover:text-cyan-500 ${
                    dark
                      ? 'text-gray-400 bg-[#161b22] border-gray-800'
                      : 'text-gray-600 bg-white border-gray-300 hover:bg-gray-50'
                  }`}>
                  {t.icon} {t.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Right: Code Editor */}
          <div className="relative">
            <Suspense fallback={
              <div className="bg-[#161b22] border border-gray-700/80 rounded-2xl h-[420px] animate-pulse" />
            }>
              <HeroCodeWindow />
            </Suspense>
          </div>
        </div>
      </section>

      {/* ── Trusted by companies ── */}
      <section className={`border-y py-8 ${dark ? 'border-gray-800/60 bg-[#0d1117]' : 'border-gray-200 bg-white'}`}>
        <div className="max-w-5xl mx-auto px-6">
          <p className={`text-center text-xs uppercase tracking-widest mb-6 ${dark ? 'text-gray-500' : 'text-gray-400'}`}>Problems asked at top companies</p>
          <CompanyLogos />
          {/* Stats strip */}
          <div className="flex flex-wrap justify-center items-center gap-3 mt-6">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              <span className="text-cyan-400">500+</span> Curated Problems
            </span>
            <span className="text-gray-600">•</span>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              <span className="text-cyan-400">15+</span> Company Tags
            </span>
            <span className="text-gray-600">•</span>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              <span className="text-cyan-400">AI</span> Hint Engine
            </span>
          </div>
        </div>
      </section>

      {/* ── Bento Grid Feature Section ── */}
      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <h2 className={`text-4xl font-black mb-3 ${dark ? 'text-white' : 'text-gray-900'}`}>
            Everything you need to{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">succeed</span>
          </h2>
          <p className={dark ? 'text-gray-400' : 'text-gray-700'}>
            Built for developers who want to crack FAANG interviews
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 auto-rows-fr">

          {/* Cell 1: Real Interview Problems — 2×2 on lg */}
          <div className="bg-[#161b22] border border-gray-800 rounded-2xl p-6 hover:border-cyan-400/40 transition md:col-span-2 lg:col-span-2 lg:row-span-2 flex flex-col">
            <div className="w-12 h-12 bg-cyan-400/10 rounded-xl flex items-center justify-center text-2xl mb-4 flex-shrink-0">⚡</div>
            <h3 className={`font-bold text-lg mb-2 ${dark ? 'text-white' : 'text-gray-900'}`}>Real Interview Problems</h3>
            <p className={`text-sm mb-4 ${dark ? 'text-gray-400' : 'text-gray-600'}`}>
              Curated DSA problems from Google, Amazon, Microsoft &amp; more.
            </p>
            {/* Company logos at reduced size */}
            <div className="scale-75 origin-left mb-4">
              <CompanyLogos />
            </div>
            <div className="mt-auto">
              <span className="text-cyan-400 font-bold text-sm">500+ curated problems</span>
            </div>
          </div>

          {/* Cell 2: AI Assistant — 2-wide on lg */}
          <div className="bg-[#161b22] border border-gray-800 rounded-2xl p-6 hover:border-cyan-400/40 transition lg:col-span-2 flex flex-col">
            <div className="w-12 h-12 bg-purple-400/10 rounded-xl flex items-center justify-center text-2xl mb-4 flex-shrink-0">🤖</div>
            <h3 className={`font-bold text-base mb-2 ${dark ? 'text-white' : 'text-gray-900'}`}>AI Assistant</h3>
            <p className={`text-sm mb-4 ${dark ? 'text-gray-400' : 'text-gray-600'}`}>
              Get instant hints, approach explanations and complexity analysis.
            </p>
            {/* Mini static chat bubble mock */}
            <div className="mt-auto bg-[#0d1117] border border-purple-400/20 rounded-xl px-4 py-3 flex items-start gap-3">
              <span className="text-lg flex-shrink-0">🤖</span>
              <p className="text-xs text-gray-300 leading-relaxed">
                Try using a <span className="text-cyan-400 font-semibold">Hash Map</span> to store visited numbers for <span className="text-cyan-400 font-semibold">O(n)</span> time complexity.
              </p>
            </div>
          </div>

          {/* Cell 3: 75+ DSA Topics — 1 wide on lg */}
          <div className="bg-[#161b22] border border-gray-800 rounded-2xl p-6 hover:border-cyan-400/40 transition lg:col-span-1 flex flex-col">
            <div className="w-12 h-12 bg-blue-400/10 rounded-xl flex items-center justify-center text-2xl mb-4 flex-shrink-0">📚</div>
            <h3 className={`font-bold text-base mb-2 ${dark ? 'text-white' : 'text-gray-900'}`}>75+ DSA Topics</h3>
            <p className={`text-sm mb-4 ${dark ? 'text-gray-400' : 'text-gray-600'}`}>
              Arrays, Trees, Graphs, DP and more — all in one place.
            </p>
            {/* Tag chips */}
            <div className="flex flex-wrap gap-1.5 mt-auto">
              {[
                { label: 'Array', tag: 'Array' },
                { label: 'Tree', tag: 'Tree' },
                { label: 'Graph', tag: 'Graph' },
                { label: 'DP', tag: 'Dynamic Programming' },
                { label: 'Stack', tag: 'Stack' },
              ].map(chip => (
                <Link
                  key={chip.tag}
                  to={`/problems?tag=${chip.tag}`}
                  className="text-xs bg-[#0d1117] text-cyan-400 px-2.5 py-1 rounded-full border border-cyan-400/20 hover:border-cyan-400/60 hover:bg-cyan-400/10 transition">
                  {chip.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Cell 4: Track Progress — 1 wide on lg */}
          <div className="bg-[#161b22] border border-gray-800 rounded-2xl p-6 hover:border-cyan-400/40 transition lg:col-span-1 flex flex-col">
            <div className="w-12 h-12 bg-green-400/10 rounded-xl flex items-center justify-center text-2xl mb-4 flex-shrink-0">📊</div>
            <h3 className={`font-bold text-base mb-2 ${dark ? 'text-white' : 'text-gray-900'}`}>Track Progress</h3>
            <p className={`text-sm mb-4 ${dark ? 'text-gray-400' : 'text-gray-600'}`}>
              Visual stats on your solving history, streaks, and skill breakdown.
            </p>
            {/* Mock stats */}
            <div className="mt-auto flex flex-col gap-2">
              <div className="flex items-center justify-between bg-[#0d1117] rounded-xl px-3 py-2">
                <span className="text-xs text-gray-400">Problems Solved</span>
                <span className="text-sm font-bold text-white">127</span>
              </div>
              <div className="flex items-center justify-between bg-[#0d1117] rounded-xl px-3 py-2">
                <span className="text-xs text-gray-400">Day Streak</span>
                <span className="text-sm font-bold text-cyan-400">🔥 12</span>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ── CTA ── */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <div className="relative bg-gradient-to-r from-cyan-400/10 via-blue-500/10 to-purple-500/10 border border-cyan-400/20 rounded-3xl p-12 text-center overflow-hidden">
          <div className="absolute inset-0 rounded-3xl overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-32 bg-cyan-400/10 blur-3xl" />
          </div>
          <div className="relative z-10">
            <div className="text-6xl mb-6">🚀</div>
            <h2 className={`text-3xl font-black mb-3 ${dark ? 'text-white' : 'text-gray-900'}`}>Ready to crack your dream job? 🚀</h2>
            <p className={`mb-8 max-w-md mx-auto ${dark ? 'text-gray-400' : 'text-gray-700'}`}>Join thousands of developers practicing DSA daily and landing offers at top tech companies.</p>
            <Link to="/signup"
              className="inline-block bg-gradient-to-r from-cyan-400 to-blue-500 text-black font-bold px-12 py-4 rounded-xl hover:opacity-90 transition shadow-xl shadow-cyan-400/25 text-base">
              Get Started Free →
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
