import { Link } from 'react-router-dom'
import { Code2, GitBranch, Sun, Moon } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import Badge from './ui/Badge'

export default function Footer() {
  const { dark, toggle } = useTheme()

  const handleSoon = (e) => e.preventDefault()

  return (
    <footer className="border-t border-nx-border mt-0" style={{background: '#0a0f1a'}}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">

          {/* Brand col */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-nx-cyan/10 border border-nx-cyan/30 flex items-center justify-center">
                <Code2 className="w-4 h-4 text-nx-cyan" />
              </div>
              <span className="font-display font-semibold text-lg">
                <span className="text-nx-text">Nex</span>
                <span className="text-nx-cyan">Qode</span>
              </span>
            </div>
            <p className="text-nx-muted text-sm leading-relaxed max-w-[200px]">Practice smarter. Interview better.</p>
          </div>

          {/* Product col */}
          <div>
            <h4 className="text-nx-text text-sm font-semibold mb-4">Product</h4>
            <ul className="space-y-2.5">
              <li><Link to="/problems" className="text-nx-muted text-sm hover:text-nx-text transition-colors">Practice</Link></li>
              <li><Link to="/interview" className="text-nx-muted text-sm hover:text-nx-text transition-colors">AI Interview</Link></li>
              <li><Link to="/dashboard" className="text-nx-muted text-sm hover:text-nx-text transition-colors">Dashboard</Link></li>
            </ul>
          </div>

          {/* Resources col */}
          <div>
            <h4 className="text-nx-text text-sm font-semibold mb-4">Resources</h4>
            <ul className="space-y-2.5">
              <li>
                <button onClick={handleSoon} className="text-nx-muted text-sm hover:text-nx-text transition-colors flex items-center gap-1.5 cursor-default">
                  DSA Roadmaps <Badge variant="info">Soon</Badge>
                </button>
              </li>
              <li>
                <button onClick={handleSoon} className="text-nx-muted text-sm hover:text-nx-text transition-colors flex items-center gap-1.5 cursor-default">
                  Daily Challenge <Badge variant="info">Soon</Badge>
                </button>
              </li>
              <li>
                <button onClick={handleSoon} className="text-nx-muted text-sm hover:text-nx-text transition-colors flex items-center gap-1.5 cursor-default">
                  Leaderboard <Badge variant="info">Soon</Badge>
                </button>
              </li>
            </ul>
          </div>

          {/* Company col */}
          <div>
            <h4 className="text-nx-text text-sm font-semibold mb-4">Company</h4>
            <ul className="space-y-2.5">
              <li>
                <a href="https://github.com/gupta-muskan880/Code-hub" target="_blank" rel="noopener noreferrer" className="text-nx-muted text-sm hover:text-nx-text transition-colors flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5" /> GitHub
                </a>
              </li>
              <li>
                <button onClick={handleSoon} className="text-nx-muted text-sm hover:text-nx-text transition-colors flex items-center gap-1.5 cursor-default">
                  About <Badge variant="info">Soon</Badge>
                </button>
              </li>
              <li>
                <button onClick={handleSoon} className="text-nx-muted text-sm hover:text-nx-text transition-colors flex items-center gap-1.5 cursor-default">
                  Privacy Policy <Badge variant="info">Soon</Badge>
                </button>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom row */}
        <div className="mt-12 pt-6 border-t border-nx-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-nx-muted text-xs">© 2025 NexQode. Built for developers.</p>
          <button
            onClick={toggle}
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-8 h-8 rounded-lg border border-nx-border flex items-center justify-center text-nx-muted hover:text-nx-text hover:border-nx-cyan/40 transition-colors"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </footer>
  )
}
