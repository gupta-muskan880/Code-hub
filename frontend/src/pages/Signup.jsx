import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { User, Mail, Lock, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react'
import NexQodeLogo from '../components/NexQodeLogo'

export default function Signup() {
  const navigate = useNavigate()
  const { signup } = useAuth()
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await signup(form.username, form.email, form.password)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.message || 'Signup failed. Please try a different username or email.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 py-12 bg-nq-bg text-nq-text">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center mb-5">
            <NexQodeLogo size="lg" />
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight">Create Free Account</h1>
          <p className="text-xs mt-1.5 text-nq-muted">
            Track solved DSA problems, save notes, and rehearse with AI mock interviews
          </p>
        </div>

        <div className="p-7 sm:p-8 rounded-2xl border border-nq-border bg-nq-card shadow-xl">
          {error && (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-500/10 dark:border-rose-500/30 dark:text-rose-400 text-xs rounded-xl px-4 py-3 mb-5 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="signup-username" className="text-xs font-semibold mb-1.5 block text-nq-text">
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-nq-subtle" aria-hidden="true" />
                <input
                  id="signup-username"
                  type="text"
                  autoComplete="username"
                  required
                  placeholder="e.g. AlgoMaster"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm border border-nq-border bg-nq-input text-nq-text placeholder-nq-subtle focus:outline-none focus:border-[#22D3EE]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="signup-email" className="text-xs font-semibold mb-1.5 block text-nq-text">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-nq-subtle" aria-hidden="true" />
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm border border-nq-border bg-nq-input text-nq-text placeholder-nq-subtle focus:outline-none focus:border-[#22D3EE]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="signup-password" className="text-xs font-semibold mb-1.5 block text-nq-text">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-nq-subtle" aria-hidden="true" />
                <input
                  id="signup-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm border border-nq-border bg-nq-input text-nq-text placeholder-nq-subtle focus:outline-none focus:border-[#22D3EE]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] dark:hover:bg-[#38BDF8] font-bold text-sm transition-colors disabled:opacity-50"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white dark:border-[#0B1017] border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-nq-border text-center">
            <p className="text-xs text-nq-muted">
              Already have an account?{' '}
              <Link to="/login" className="text-nq-accent-text font-bold hover:underline">
                Sign In
              </Link>
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          <div className="flex items-center justify-center gap-1 text-[11px] text-nq-muted">
            <CheckCircle2 className="w-3.5 h-3.5 text-nq-accent-text" aria-hidden="true" />
            <span>AI Mentor</span>
          </div>
          <div className="flex items-center justify-center gap-1 text-[11px] text-nq-muted">
            <CheckCircle2 className="w-3.5 h-3.5 text-nq-accent-text" aria-hidden="true" />
            <span>Mock Interviews</span>
          </div>
          <div className="flex items-center justify-center gap-1 text-[11px] text-nq-muted">
            <CheckCircle2 className="w-3.5 h-3.5 text-nq-accent-text" aria-hidden="true" />
            <span>Free Access</span>
          </div>
        </div>
      </div>
    </div>
  )
}
