import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Code2,
  Map,
  Mic,
  Network,
  Trophy,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  BarChart2,
  Bookmark,
  Award,
  ChevronDown,
  Crown,
  User as UserIcon,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import NexQodeLogo from './NexQodeLogo'

const primaryLinks = [
  { to: '/problems', label: 'Practice', icon: Code2 },
  { to: '/roadmaps', label: 'DSA Roadmaps', icon: Map },
  { to: '/visualize', label: 'Visualizer', icon: Network },
  { to: '/interview', label: 'AI Interview', icon: Mic },
  { to: '/contests', label: 'Contests', icon: Trophy, status: 'Soon' },
]

const workspaceLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/learning', label: 'Learning Hub', icon: Network },
  { to: '/sql', label: 'SQL Playground', icon: Code2 },
  { to: '/labs', label: 'CS & Aptitude Labs', icon: Award },
  { to: '/assessments', label: 'Placement Mocks', icon: Trophy },
  { to: '/system-design', label: 'System Design Lab', icon: Network },
  { to: '/career', label: 'Career Hub', icon: Map },
  { to: '/admin', label: 'Admin Console', icon: Crown },
  { to: '/profile', label: 'Coding Profile', icon: UserIcon },
  { to: '/analytics', label: 'Analytics', icon: BarChart2 },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/bookmarks', label: 'Bookmarks', icon: Bookmark },
  { to: '/badges', label: 'Badges', icon: Award },
]

export default function Navbar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef(null)

  useEffect(() => {
    setMobileMenuOpen(false)
    setUserMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false)
        setUserMenuOpen(false)
      }
    }
    const onPointerDown = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [])

  const isLinkActive = (to) => {
    if (to === '/problems') return pathname === '/problems' || pathname.startsWith('/problems/')
    return pathname === to
  }

  const handleLogout = () => {
    logout()
    setMobileMenuOpen(false)
    setUserMenuOpen(false)
    navigate('/')
  }

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 border-b border-nq-border backdrop-blur-md transition-colors duration-200"
      style={{ backgroundColor: 'var(--nq-nav-bg)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link
          to="/"
          aria-label="NexQode Home"
          className="flex items-center shrink-0 rounded-lg focus-visible:outline-2"
        >
          <NexQodeLogo size="md" />
        </Link>

        {/* Desktop Primary Navigation */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
          <ul className="flex items-center gap-1">
            {primaryLinks.map((item) => {
              const active = isLinkActive(item.to)
              const IconComp = item.icon
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={`relative px-3.5 py-2 rounded-lg text-[13px] font-semibold transition-colors flex items-center gap-2 whitespace-nowrap border ${
                      active
                        ? 'bg-nq-card text-nq-text border-nq-border-strong'
                        : 'border-transparent text-nq-muted hover:text-nq-text hover:bg-nq-card/60'
                    }`}
                  >
                    <IconComp
                      className={`w-4 h-4 ${active ? 'text-nq-accent-text' : 'text-nq-muted'}`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                    {item.status && (
                      <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-nq-surface text-nq-accent-text border border-nq-border">
                        {item.status}
                      </span>
                    )}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-3 -bottom-[1px] h-[2px] rounded-full bg-nq-accent"
                      />
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggle}
            aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-pressed={!dark}
            className="w-9 h-9 rounded-lg flex items-center justify-center border border-slate-300 bg-white text-slate-700 hover:text-slate-900 hover:border-slate-400 dark:border-nq-border dark:bg-nq-card dark:text-nq-muted dark:hover:text-nq-text dark:hover:border-nq-border-strong transition-colors"
          >
            {dark ? <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
          </button>

          {user ? (
            <div className="relative flex items-center gap-2" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                aria-haspopup="true"
                aria-controls="user-workspace-menu"
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:border-slate-400 dark:border-nq-border dark:bg-nq-card dark:hover:border-nq-border-strong transition-colors"
              >
                <span className="w-6 h-6 rounded-md bg-cyan-700 text-white dark:bg-brand-cyan dark:text-[#0B1017] flex items-center justify-center font-bold text-xs">
                  {user.username?.[0]?.toUpperCase() || <UserIcon className="w-3.5 h-3.5" />}
                </span>
                <span className="hidden sm:inline text-xs font-semibold text-nq-text max-w-[110px] truncate">
                  {user.username}
                </span>
                {user.role === 'admin' && (
                  <Crown className="hidden sm:inline w-3.5 h-3.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                )}
                <ChevronDown className="w-3.5 h-3.5 text-nq-muted" aria-hidden="true" />
              </button>

              {userMenuOpen && (
                <div
                  id="user-workspace-menu"
                  className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-nq-border bg-nq-card shadow-xl py-1.5 z-50"
                >
                  <div className="px-3.5 py-2 border-b border-nq-border">
                    <p className="text-xs font-bold text-nq-text truncate">{user.username}</p>
                    <p className="text-[11px] text-nq-muted truncate">{user.email}</p>
                  </div>
                  <div className="py-1">
                    {workspaceLinks.map((item) => {
                      const IconComp = item.icon
                      const active = pathname === item.to
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          aria-current={active ? 'page' : undefined}
                          className={`flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium transition-colors ${
                            active
                              ? 'bg-nq-surface text-nq-accent-text font-semibold'
                              : 'text-nq-muted hover:text-nq-text hover:bg-nq-surface/60'
                          }`}
                        >
                          <IconComp className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{item.label}</span>
                        </Link>
                      )
                    })}
                  </div>
                  <div className="border-t border-nq-border pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-lg text-[13px] font-semibold border border-slate-300 text-slate-700 hover:text-slate-900 hover:bg-slate-50 hover:border-slate-400 dark:border-transparent dark:text-nq-muted dark:hover:text-nq-text dark:hover:bg-nq-card transition-colors"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="px-4 py-2 rounded-lg text-[13px] font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] dark:hover:bg-[#38BDF8] transition-colors"
              >
                Get Started
              </Link>
            </div>
          )}

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-primary-nav"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center border border-nq-border bg-nq-card text-nq-text hover:border-nq-border-strong transition-colors"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" aria-hidden="true" /> : <Menu className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          id="mobile-primary-nav"
          aria-label="Mobile"
          className="lg:hidden border-t border-nq-border bg-nq-bg px-4 py-4 space-y-4 max-h-[calc(100dvh-4rem)] overflow-y-auto"
        >
          <ul className="space-y-1">
            {primaryLinks.map((item) => {
              const IconComp = item.icon
              const active = isLinkActive(item.to)
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold border transition-colors ${
                      active
                        ? 'bg-nq-card text-nq-text border-nq-border-strong'
                        : 'border-transparent text-nq-muted hover:text-nq-text hover:bg-nq-card/60'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <IconComp className={`w-4 h-4 ${active ? 'text-nq-accent-text' : ''}`} aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.status && (
                      <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-nq-surface text-nq-accent-text border border-nq-border">
                        {item.status}
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>

          {user ? (
            <div className="pt-3 border-t border-nq-border space-y-1">
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-nq-subtle">
                Workspace
              </p>
              {workspaceLinks.map((item) => {
                const IconComp = item.icon
                const active = pathname === item.to
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
                      active ? 'bg-nq-card text-nq-accent-text font-semibold' : 'text-nq-muted hover:text-nq-text'
                    }`}
                  >
                    <IconComp className="w-4 h-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Log Out</span>
              </button>
            </div>
          ) : (
            <div className="pt-3 border-t border-nq-border grid grid-cols-2 gap-2.5">
              <Link
                to="/login"
                className="py-2.5 px-4 rounded-lg text-center text-sm font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-nq-border dark:bg-nq-card dark:text-nq-text"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="py-2.5 px-4 rounded-lg text-center text-sm font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017]"
              >
                Get Started
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  )
}
