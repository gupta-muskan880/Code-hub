import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import NexQodeLogo from './NexQodeLogo'

function GitHubIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  )
}

const productLinks = [
  { label: 'Practice Problems', to: '/problems' },
  { label: 'DSA Roadmaps', to: '/roadmaps' },
  { label: 'Algorithm Visualizer', to: '/visualize' },
  { label: 'AI Mock Interview', to: '/interview' },
  { label: 'Contests (Coming Soon)', to: '/contests' },
]

const resourceLinks = [
  { label: 'Leaderboard', to: '/leaderboard' },
  { label: 'Universal Coding Profile', to: '/profile' },
  { label: 'Progress Analytics', to: '/analytics' },
  { label: 'Developer Dashboard', to: '/dashboard' },
  { label: 'Saved Bookmarks', to: '/bookmarks' },
]

const companyLinks = [
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
  { label: 'Privacy Policy', to: '/privacy' },
  { label: 'Terms', to: '/terms' },
]

export default function Footer() {
  return (
    <footer className="border-t border-nq-border bg-nq-bg text-nq-muted">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-10 border-b border-nq-border">
          {/* Brand Summary */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center">
              <NexQodeLogo size="md" />
            </Link>
            <p className="text-sm leading-relaxed max-w-xs text-slate-600 dark:text-slate-300">
              Structured DSA practice, multi-language execution, and adaptive AI technical interviews built for focused software engineers.
            </p>
            <a
              href="https://github.com/mg8881154-glitch/Code-hub"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-nq-border bg-nq-card text-xs font-semibold text-nq-text hover:border-nq-border-strong transition-colors"
            >
              <GitHubIcon className="w-4 h-4 text-nq-accent-text" />
              <span>GitHub Repository</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-nq-muted" aria-hidden="true" />
            </a>
          </div>

          {/* Product */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Product</h2>
            <ul className="space-y-2.5 text-sm">
              {productLinks.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="hover:text-nq-accent-text transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Resources</h2>
            <ul className="space-y-2.5 text-sm">
              {resourceLinks.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="hover:text-nq-accent-text transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company & Legal */}
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Company</h2>
            <ul className="space-y-2.5 text-sm">
              {companyLinks.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="hover:text-nq-accent-text transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-nq-subtle">
          <p>© {new Date().getFullYear()} NexQode. Built for algorithmic mastery and interview readiness.</p>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className="hover:text-nq-text transition-colors">Privacy</Link>
            <Link to="/terms" className="hover:text-nq-text transition-colors">Terms</Link>
            <a
              href="https://github.com/mg8881154-glitch/Code-hub"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-nq-text transition-colors inline-flex items-center gap-1"
            >
              <span>GitHub</span>
              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
