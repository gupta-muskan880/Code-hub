import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api'
import { Mail, Lock, ArrowRight, AlertCircle, ShieldCheck, CheckCircle2 } from 'lucide-react'
import NexQodeLogo from '../components/NexQodeLogo'

export default function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState('login') // 'login' | 'forgot' | 'reset'
  const [resetForm, setResetForm] = useState({ token: '', newPassword: '' })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)
    try {
      await login(form.email, form.password)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password. Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  const handleForgot = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)
    try {
      const res = await api.post('/auth/forgot-password', { email: form.email })
      setInfo(
        res.data?.emailConfigured
          ? res.data.message
          : `${res.data?.message || 'Reset requested.'} (SMTP is not configured in this environment.)`
      )
      setMode('reset')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not process password reset request.')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)
    try {
      const res = await api.post('/auth/reset-password', resetForm)
      setInfo(res.data?.message || 'Password updated. You can now sign in.')
      setMode('login')
      setResetForm({ token: '', newPassword: '' })
    } catch (err) {
      setError(err.response?.data?.message || 'Reset token is invalid or expired.')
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
          <h1 className="text-2xl font-extrabold tracking-tight">
            {mode === 'login' ? 'Welcome Back' : mode === 'forgot' ? 'Forgot Password' : 'Reset Password'}
          </h1>
          <p className="text-xs mt-1.5 text-nq-muted">
            Sign in to continue your algorithmic practice and interview prep
          </p>
        </div>

        <div className="p-7 sm:p-8 rounded-2xl border border-nq-border bg-nq-card shadow-xl">
          {error && (
            <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-500/10 dark:border-rose-500/30 dark:text-rose-400 text-xs rounded-xl px-4 py-3 mb-5 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
          {info && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-400 text-xs rounded-xl px-4 py-3 mb-5 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{info}</span>
            </div>
          )}

          {mode === 'forgot' ? (
            <form onSubmit={handleForgot} className="space-y-4">
              <p className="text-xs text-nq-muted">Enter your email address to request a password reset token.</p>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg text-sm border border-nq-border bg-nq-input text-nq-text focus:outline-none focus:border-[#22D3EE]"
              />
              <button disabled={loading} type="submit" className="w-full py-2.5 rounded-lg bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] font-bold text-sm disabled:opacity-50">
                {loading ? 'Requesting…' : 'Request Reset Token'}
              </button>
              <button type="button" onClick={() => setMode('login')} className="w-full text-xs text-nq-muted hover:underline">
                Back to Sign In
              </button>
            </form>
          ) : mode === 'reset' ? (
            <form onSubmit={handleReset} className="space-y-4">
              <input
                type="text"
                required
                placeholder="Paste reset token"
                value={resetForm.token}
                onChange={(e) => setResetForm({ ...resetForm, token: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg text-sm border border-nq-border bg-nq-input text-nq-text focus:outline-none focus:border-[#22D3EE]"
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="New password (8+ chars, letters & numbers)"
                value={resetForm.newPassword}
                onChange={(e) => setResetForm({ ...resetForm, newPassword: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg text-sm border border-nq-border bg-nq-input text-nq-text focus:outline-none focus:border-[#22D3EE]"
              />
              <button disabled={loading} type="submit" className="w-full py-2.5 rounded-lg bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] font-bold text-sm disabled:opacity-50">
                {loading ? 'Resetting…' : 'Reset Password'}
              </button>
              <button type="button" onClick={() => setMode('login')} className="w-full text-xs text-nq-muted hover:underline">
                Back to Sign In
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="text-xs font-semibold mb-1.5 block text-nq-text">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-nq-subtle" aria-hidden="true" />
                  <input
                    id="login-email"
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
                <label htmlFor="login-password" className="text-xs font-semibold mb-1.5 block text-nq-text">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-nq-subtle" aria-hidden="true" />
                  <input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm border border-nq-border bg-nq-input text-nq-text placeholder-nq-subtle focus:outline-none focus:border-[#22D3EE]"
                  />
                </div>
              </div>

              <div className="text-right">
                <button type="button" onClick={() => { setError(''); setInfo(''); setMode('forgot') }} className="text-[11px] text-nq-accent-text hover:underline">
                  Forgot password?
                </button>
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
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-nq-border text-center">
            <p className="text-xs text-nq-muted">
              Don&apos;t have an account yet?{' '}
              <Link to="/signup" className="text-nq-accent-text font-bold hover:underline">
                Create account free
              </Link>
            </p>
          </div>
        </div>

        <div className="mt-5 text-center">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-nq-subtle">
            <ShieldCheck className="w-3.5 h-3.5 text-nq-accent-text" aria-hidden="true" />
            <span>Encrypted credentials &amp; secure JWT session</span>
          </span>
        </div>
      </div>
    </div>
  )
}
