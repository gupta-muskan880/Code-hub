import { useEffect, useState } from 'react'
import { ShieldCheck, Users, AlertTriangle, Activity, FileWarning, RefreshCw, CheckCircle2, Lock } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api'
import { useAuth } from '../context/AuthContext'

const TABS = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'users', label: 'Users & Roles', icon: Users },
  { id: 'issues', label: 'Judge Issues', icon: AlertTriangle },
  { id: 'reports', label: 'Moderation', icon: FileWarning },
  { id: 'audit', label: 'Audit Logs', icon: ShieldCheck },
]

export default function AdminDashboard() {
  const { user } = useAuth()
  const [tab, setTab] = useState('overview')
  const [loading, setLoading] = useState(true)
  const [overview, setOverview] = useState(null)
  const [users, setUsers] = useState([])
  const [issues, setIssues] = useState([])
  const [reports, setReports] = useState([])
  const [logs, setLogs] = useState([])
  const [error, setError] = useState('')

  const loadAll = async () => {
    setLoading(true)
    setError('')
    try {
      const [ov, us, iss, rep, aud] = await Promise.all([
        api.get('/api/admin/overview'),
        api.get('/api/admin/users'),
        api.get('/api/admin/judge-issues'),
        api.get('/api/admin/message-reports'),
        api.get('/api/admin/audit-logs'),
      ])
      setOverview(ov.data)
      setUsers(us.data.users || [])
      setIssues(iss.data.issues || [])
      setReports(rep.data.reports || [])
      setLogs(aud.data.logs || [])
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Admin access required or backend unavailable.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user?.role === 'admin') loadAll()
    else setLoading(false)
  }, [user?.role])

  const updateRole = async (userId, nextRole) => {
    try {
      await api.patch(`/api/admin/users/${userId}/role`, { role: nextRole })
      toast.success(`Role updated to ${nextRole}`)
      loadAll()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not update role')
    }
  }

  const resolveIssue = async (problemId) => {
    try {
      await api.patch(`/api/admin/judge-issues/${problemId}/resolve`)
      toast.success('Issue marked resolved')
      loadAll()
    } catch {
      toast.error('Failed to resolve issue')
    }
  }

  const updateReport = async (id, status) => {
    try {
      await api.patch(`/api/admin/message-reports/${id}`, { status })
      toast.success(`Report ${status}`)
      loadAll()
    } catch {
      toast.error('Failed to update report')
    }
  }

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen pt-24 pb-16 px-4 bg-nq-bg text-nq-text flex items-center justify-center">
        <div className="max-w-md w-full p-8 rounded-2xl border border-nq-border bg-nq-surface text-center">
          <Lock className="w-10 h-10 text-amber-700 dark:text-amber-400 mx-auto mb-3" />
          <h1 className="text-xl font-bold mb-2">Administrator Access Required</h1>
          <p className="text-sm text-nq-muted">
            This console is restricted by server-side RBAC to accounts with the <code className="px-1.5 py-0.5 rounded bg-nq-bg border border-nq-border">admin</code> role.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen pt-24 pb-16 px-4 sm:px-6 lg:px-8 bg-nq-bg text-nq-text">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2.5">
              <ShieldCheck className="w-7 h-7 text-nq-accent" />
              Admin Console
            </h1>
            <p className="text-sm text-nq-muted mt-1">
              Server-enforced RBAC · Persistence mode: <span className="font-semibold text-nq-text">{overview?.mode || '—'}</span>
            </p>
          </div>
          <button
            onClick={loadAll}
            className="px-3.5 py-2 rounded-lg border border-nq-border bg-nq-surface text-sm font-medium flex items-center gap-2 hover:border-nq-accent transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-6 border-b border-nq-border pb-3">
          {TABS.map((t) => {
            const Icon = t.icon
            const active = tab === t.id
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${
                  active ? 'bg-nq-accent text-white dark:text-slate-950 font-semibold' : 'bg-nq-surface text-nq-muted border border-nq-border hover:text-nq-text'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            )
          })}
        </div>

        {error && (
          <div className="p-4 mb-6 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300 text-sm">{error}</div>
        )}

        {tab === 'overview' && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {[
                ['Users', overview.usersCount],
                ['Problems', overview.problemsCount],
                ['DSA Submissions', overview.submissionsCount],
                ['SQL Submissions', overview.sqlSubmissionsCount],
                ['Quiz Attempts', overview.quizAttemptsCount],
                ['Assessments', overview.assessmentsCount],
                ['Internships', overview.internshipsCount],
                ['Contests', overview.contestsCount],
                ['Open Judge Issues', overview.openJudgeIssues],
                ['Open Reports', overview.openMessageReports],
              ].map(([label, val]) => (
                <div key={label} className="p-4 rounded-xl border border-nq-border bg-nq-surface">
                  <div className="text-xs text-nq-muted">{label}</div>
                  <div className="text-2xl font-bold mt-1">{val ?? 0}</div>
                </div>
              ))}
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-5 rounded-xl border border-nq-border bg-nq-surface">
                <h2 className="font-semibold mb-3">Submission Queue Health</h2>
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <div><span className="text-nq-muted block text-xs">Active</span>{overview.queue?.active ?? 0}</div>
                  <div><span className="text-nq-muted block text-xs">Queued</span>{overview.queue?.queued ?? 0}</div>
                  <div><span className="text-nq-muted block text-xs">Concurrency</span>{overview.queue?.concurrency ?? 4}</div>
                  <div><span className="text-nq-muted block text-xs">Completed</span>{overview.queue?.completed ?? 0}</div>
                  <div><span className="text-nq-muted block text-xs">Retried</span>{overview.queue?.retried ?? 0}</div>
                  <div><span className="text-nq-muted block text-xs">Rejected</span>{overview.queue?.rejected ?? 0}</div>
                </div>
              </div>
              <div className="p-5 rounded-xl border border-nq-border bg-nq-surface">
                <h2 className="font-semibold mb-3">Integration Configuration Status</h2>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(overview.env || {}).map(([k, ok]) => (
                    <span
                      key={k}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                        ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-400' : 'border-nq-border bg-nq-bg text-nq-muted'
                      }`}
                    >
                      {k}: {ok ? 'configured' : 'unset'}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="rounded-xl border border-nq-border bg-nq-surface overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-nq-border text-nq-muted text-left">
                <tr>
                  <th className="p-3">Username</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nq-border">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="p-3 font-medium">{u.username}</td>
                    <td className="p-3 text-nq-muted">{u.email}</td>
                    <td className="p-3"><span className="px-2 py-0.5 rounded bg-nq-bg border border-nq-border text-xs">{u.role}</span></td>
                    <td className="p-3">
                      {String(u._id) !== String(user.id) && (
                        <button
                          onClick={() => updateRole(u._id, u.role === 'admin' ? 'user' : 'admin')}
                          className="text-xs px-2.5 py-1 rounded border border-nq-border hover:border-nq-accent"
                        >
                          Make {u.role === 'admin' ? 'User' : 'Admin'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'issues' && (
          <div className="space-y-3">
            {issues.length === 0 ? (
              <div className="p-8 rounded-xl border border-nq-border bg-nq-surface text-center text-sm text-nq-muted">No judge issues logged.</div>
            ) : issues.map((iss) => (
              <div key={iss.problemId} className="p-4 rounded-xl border border-nq-border bg-nq-surface flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold">{iss.problemTitle || iss.problemId}</div>
                  <div className="text-xs text-nq-muted mt-0.5">Reason: {iss.reason} · Occurrences: {iss.occurrences}</div>
                </div>
                {iss.resolved ? (
                  <span className="text-xs text-emerald-800 dark:text-emerald-400 flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Resolved</span>
                ) : (
                  <button onClick={() => resolveIssue(iss.problemId)} className="text-xs px-3 py-1.5 rounded-lg bg-nq-accent text-white dark:text-slate-950 font-semibold">
                    Mark Resolved
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'reports' && (
          <div className="space-y-3">
            {reports.length === 0 ? (
              <div className="p-8 rounded-xl border border-nq-border bg-nq-surface text-center text-sm text-nq-muted">No moderation reports.</div>
            ) : reports.map((r) => (
              <div key={r._id} className="p-4 rounded-xl border border-nq-border bg-nq-surface flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium">Message: {r.messageId}</div>
                  <div className="text-xs text-nq-muted">{r.reason} · Status: {r.status}</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => updateReport(r._id, 'resolved')} className="text-xs px-2.5 py-1 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 dark:bg-transparent dark:border-emerald-500/40 dark:text-emerald-400">Resolve</button>
                  <button onClick={() => updateReport(r._id, 'dismissed')} className="text-xs px-2.5 py-1 rounded border border-nq-border text-nq-muted">Dismiss</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'audit' && (
          <div className="rounded-xl border border-nq-border bg-nq-surface overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-nq-border text-nq-muted text-left">
                <tr>
                  <th className="p-3">Time</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Success</th>
                  <th className="p-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nq-border">
                {logs.map((l) => (
                  <tr key={l._id}>
                    <td className="p-3 text-nq-muted whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                    <td className="p-3 font-mono">{l.action}</td>
                    <td className="p-3">{l.email || '—'}</td>
                    <td className="p-3">{l.success ? '✓' : '✗'}</td>
                    <td className="p-3 text-nq-muted">{l.details || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
