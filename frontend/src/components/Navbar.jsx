import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import {
  Code2, Flame, Bell, Menu, X, Moon, Sun, ChevronDown
} from 'lucide-react'
import Badge from './ui/Badge'
import axios from 'axios'

const NAV_LINKS = [
  { label: 'Practice', to: '/problems', soon: false },
  { label: 'DSA Roadmaps', to: null, soon: true },
  { label: 'AI Interview', to: '/interview', soon: false },
  { label: 'Contests', to: null, soon: true },
]

export default function Navbar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, token, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [dueCount, setDueCount] = useState(0)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!user || !token) return
    axios
      .get('http://localhost:5000/api/revision/stats', {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then(res => setDueCount(res.data.dueToday ?? 0))
      .catch(() => {})
  }, [user, token])

  const handleLogout = () => { logout(); navigate('/'); setMobileOpen(false) }

  const handleSoon = (e) => { e.preventDefault() }

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 backdrop-blur-md ${
        scrolled ? 'border-b border-nx-border' : 'border-b border-transparent'
      }`}
      style={{background: 'rgba(9,13,20,0.85)'}}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">

        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2 flex-shrink-0 group"
          onClick={() => setMobileOpen(false)}
        >
          <div className="w-7 h-7 rounded-lg bg-nx-cyan/10 border border-nx-cyan/30 flex items-center justify-center">
            <Code2 className="w-4 h-4 text-nx-cyan" />
          </div>
          <span className="font-display font-semibold text-lg tracking-tight">
            <span className="text-nx-text">Nex</span>
            <span className="text-nx-cyan">Qode</span>
          </span>
        </Link>

        {/* Desktop nav links */}
        <div className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map(link =>
            link.soon ? (
              <button
                key={link.label}
                onClick={handleSoon}
                className="flex items-center gap-1.5 text-sm text-nx-muted hover:text-nx-text transition-colors cursor-default"
              >
                {link.label}
                <Badge variant="info">Soon</Badge>
              </button>
            ) : (
              <Link
                key={link.label}
                to={link.to}
                className={`text-sm font-medium transition-colors ${
                  pathname === link.to
                    ? 'text-nx-cyan'
                    : 'text-nx-muted hover:text-nx-text'
                }`}
              >
                {link.label}
              </Link>
            )
          )}
        </div>

        {/* Right side */}
        <div className="hidden md:flex items-center gap-3">
          {/* Theme toggle */}
          <button
            onClick={toggle}
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-8 h-8 rounded-lg border border-nx-border flex items-center justify-center text-nx-muted hover:text-nx-text hover:border-nx-cyan/40 transition-colors"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <>
              {/* Streak */}
              <div className="flex items-center gap-1 text-sm">
                <Flame className="w-4 h-4 text-orange-400" />
                <span className="text-nx-text font-semibold">{user.streak ?? '—'}</span>
              </div>
              {/* Bell */}
              <button aria-label="Notifications" className="w-8 h-8 rounded-lg border border-nx-border flex items-center justify-center text-nx-muted hover:text-nx-text transition-colors">
                <Bell className="w-4 h-4" />
              </button>
              {/* Profile dropdown */}
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(v => !v)}
                  className="flex items-center gap-2 px-2 py-1 rounded-xl border border-nx-border hover:border-nx-cyan/40 transition-colors"
                >
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-nx-cyan to-nx-indigo flex items-center justify-center text-[#090D14] font-bold text-xs">
                    {user.username?.[0]?.toUpperCase()}
                  </div>
                  <span className="text-sm text-nx-text font-medium">{user.username}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-nx-muted" />
                </button>
                {profileOpen && (
                  <div
                    className="absolute right-0 top-full mt-2 w-44 rounded-xl border border-nx-border py-1 z-50"
                    style={{background: '#111827'}}
                  >
                    <Link
                      to="/dashboard"
                      onClick={() => setProfileOpen(false)}
                      className="block px-4 py-2 text-sm text-nx-muted hover:text-nx-text hover:bg-white/5 transition-colors"
                    >Dashboard</Link>
                    <Link
                      to="/revision"
                      onClick={() => setProfileOpen(false)}
                      className="block px-4 py-2 text-sm text-nx-muted hover:text-nx-text hover:bg-white/5 transition-colors"
                    >
                      Revision
                      {dueCount > 0 && (
                        <span className="ml-2 text-xs bg-nx-cyan/20 text-nx-cyan px-1.5 py-0.5 rounded-full">
                          {dueCount}
                        </span>
                      )}
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="block px-4 py-2 text-sm text-nx-muted hover:text-nx-text hover:bg-white/5 transition-colors"
                    >My Profile</Link>
                    <div className="h-px bg-nx-border my-1" />
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                    >Logout</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm text-nx-muted hover:text-nx-text transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5"
              >Login</Link>
              <Link
                to="/signup"
                className="text-sm font-semibold px-4 py-1.5 rounded-xl transition-opacity hover:opacity-90"
                style={{background: 'linear-gradient(135deg, #22D3EE, #38bdf8)',
                  color: '#090D14',}}
              >Get Started</Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden w-8 h-8 flex items-center justify-center text-nx-muted hover:text-nx-text transition-colors"
          onClick={() => setMobileOpen(v => !v)}
          aria-label="Toggle mobile menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu panel */}
      {mobileOpen && (
        <div
          className="md:hidden border-t border-nx-border px-4 py-4 flex flex-col gap-3"
          style={{background: 'rgba(9,13,20,0.98)'}}
        >
          {NAV_LINKS.map(link =>
            link.soon ? (
              <button
                key={link.label}
                onClick={handleSoon}
                className="flex items-center gap-2 text-sm text-nx-muted py-2 cursor-default text-left"
              >
                {link.label}
                <Badge variant="info">Soon</Badge>
              </button>
            ) : (
              <Link
                key={link.label}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className={`text-sm font-medium py-2 transition-colors ${
                  pathname === link.to ? 'text-nx-cyan' : 'text-nx-muted hover:text-nx-text'
                }`}
              >
                {link.label}
              </Link>
            )
          )}
          <div className="h-px bg-nx-border" />
          <button
            onClick={toggle}
            className="flex items-center gap-2 text-sm text-nx-muted py-2"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {dark ? 'Light mode' : 'Dark mode'}
          </button>
          {user ? (
            <>
              <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="text-sm text-nx-muted hover:text-nx-text py-2">Dashboard</Link>
              <Link to="/revision" onClick={() => setMobileOpen(false)} className="text-sm text-nx-muted hover:text-nx-text py-2 flex items-center gap-2">
                Revision
                {dueCount > 0 && (
                  <span className="text-xs bg-nx-cyan/20 text-nx-cyan px-1.5 py-0.5 rounded-full">
                    {dueCount}
                  </span>
                )}
              </Link>
              <button onClick={handleLogout} className="text-sm text-red-400 py-2 text-left">Logout</button>
            </>
          ) : (
            <div className="flex flex-col gap-2 pt-1">
              <Link to="/login" onClick={() => setMobileOpen(false)} className="text-sm text-nx-muted hover:text-nx-text py-2">Login</Link>
              <Link
                to="/signup"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-semibold text-center px-4 py-2 rounded-xl"
                style={{background: 'linear-gradient(135deg, #22D3EE, #38bdf8)', color: '#090D14'}}
              >Get Started</Link>
            </div>
          )}
        </div>
      )}
    </nav>
  )
}
