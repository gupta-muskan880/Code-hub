import { useState, useEffect } from 'react'
import { Trophy, ShieldAlert, Server } from 'lucide-react'
import api from '../api'

export default function Contests() {
  const [status, setStatus] = useState(null)

  useEffect(() => {
    api.get('/api/contests').then((r) => setStatus(r.data)).catch(() => setStatus(null))
  }, [])

  return (
    <div className="pt-24 pb-16 min-h-screen bg-nq-bg text-nq-text px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="p-6 rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none space-y-3">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-cyan-700 dark:text-[#22D3EE]" />
            <h1 className="text-2xl font-extrabold">Contests & Coding Battles</h1>
          </div>
          <p className="text-sm text-nq-muted">
            Competitive events are integrity-gated so ratings and standings can never be inflated by unverified verdicts.
          </p>
          <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-900/20 dark:text-amber-200 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
            <span>
              {status?.gateReason ||
                'Rated contests and 1v1 coding battles remain gated until a live sandboxed execution provider and validated test suites are active.'}
            </span>
          </div>
          {status?.provider && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              <div className="p-3 rounded-lg bg-nq-bg border border-slate-200 dark:border-nq-border flex items-center gap-2">
                <Server className="w-4 h-4 text-cyan-700 dark:text-[#22D3EE]" />
                <span>Piston configured: <strong>{status.provider.piston?.configured ? 'Yes' : 'No'}</strong> ({status.provider.piston?.urlHost})</span>
              </div>
              <div className="p-3 rounded-lg bg-nq-bg border border-slate-200 dark:border-nq-border flex items-center gap-2">
                <Server className="w-4 h-4 text-violet-700 dark:text-violet-400" />
                <span>Judge0 configured: <strong>{status.provider.judge0?.configured ? 'Yes' : 'No'}</strong></span>
              </div>
            </div>
          )}
        </div>
        <div className="p-6 rounded-2xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none text-xs text-nq-muted">
          No active rated contests scheduled yet. Use the <strong>Practice Hub</strong>, <strong>SQL Playground</strong>, and <strong>CS & Aptitude Labs</strong> while external judge provisioning is completed.
        </div>
      </div>
    </div>
  )
}
