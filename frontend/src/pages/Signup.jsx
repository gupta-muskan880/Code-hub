import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Code2, Eye, EyeOff } from 'lucide-react'

export default function Signup() {
  const navigate = useNavigate()
  const { signup } = useAuth()
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await signup(form.username, form.email, form.password)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.message || 'Signup failed. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-nx-bg" >
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex flex-col items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-nx-cyan/10 border border-nx-cyan/30 flex items-center justify-center">
              <Code2 className="w-5 h-5 text-nx-cyan" />
            </div>
            <span className="font-display font-semibold text-xl tracking-tight">
              <span className="text-nx-text">Nex</span>
              <span className="text-nx-cyan">Qode</span>
            </span>
          </Link>
          <p className="text-nx-muted text-sm mt-2">Create your free account</p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-nx-border p-6" style={{ background: 'var(--bg-card)' }}>
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl px-4 py-2.5 mb-5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-nx-muted mb-1.5">Username</label>
              <input
                type="text"
                required
                placeholder="yourname"
                value={form.username}
                onChange={e => setForm({ ...form, username: e.target.value })}
                className="w-full rounded-xl px-4 py-2.5 text-sm text-nx-text placeholder-nx-muted/50 border border-nx-border focus:outline-none focus:border-nx-cyan/60 transition-colors"
                style={{ background: 'var(--bg-primary)' }}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-nx-muted mb-1.5">Email</label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl px-4 py-2.5 text-sm text-nx-text placeholder-nx-muted/50 border border-nx-border focus:outline-none focus:border-nx-cyan/60 transition-colors"
                style={{ background: 'var(--bg-primary)' }}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-nx-muted mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-xl px-4 py-2.5 pr-10 text-sm text-nx-text placeholder-nx-muted/50 border border-nx-border focus:outline-none focus:border-nx-cyan/60 transition-colors"
                  style={{ background: 'var(--bg-primary)' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-nx-muted hover:text-nx-text transition-colors"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 mt-2"
              style={{ background: 'linear-gradient(135deg, #22D3EE, #38bdf8)', color: '#090D14' }}
            >
              {loading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-nx-muted mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-nx-cyan hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
