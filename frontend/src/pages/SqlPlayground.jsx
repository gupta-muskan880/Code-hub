import { useState, useEffect, useCallback } from 'react'
import Editor from '@monaco-editor/react'
import toast from 'react-hot-toast'
import { Database, Play, Send, CheckCircle2, XCircle, Loader2, Search, History, Table2 } from 'lucide-react'
import api from '../api'
import { getAccessToken } from '../utils/session'

export default function SqlPlayground() {
  const [problems, setProblems] = useState([])
  const [selected, setSelected] = useState(null)
  const [samplePreview, setSamplePreview] = useState([])
  const [query, setQuery] = useState('')
  const [running, setRunning] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const [difficulty, setDifficulty] = useState('All')
  const [search, setSearch] = useState('')
  const [analytics, setAnalytics] = useState(null)
  const [history, setHistory] = useState([])

  const loadAnalytics = useCallback(() => {
    if (!getAccessToken()) return
    api.get('/api/sql/analytics/me').then((r) => setAnalytics(r.data)).catch(() => {})
    api.get('/api/sql/submissions/me').then((r) => setHistory(r.data?.submissions || [])).catch(() => {})
  }, [])

  useEffect(() => {
    api.get('/api/sql/problems').then((r) => {
      const list = r.data?.problems || []
      setProblems(list)
      if (list[0]) pickProblem(list[0])
    }).catch(() => toast.error('Failed to load SQL problems'))
    loadAnalytics()
  }, [loadAnalytics])

  const pickProblem = (p) => {
    setSelected(p)
    setQuery(p.starterSql || '')
    setResult(null)
    setSamplePreview([])
    api.get(`/api/sql/problems/${p.id}`).then((r) => {
      setSamplePreview(r.data?.samplePreview || [])
    }).catch(() => {})
  }

  const runQuery = async () => {
    if (!selected || running) return
    setRunning(true)
    setResult(null)
    try {
      const r = await api.post('/api/sql/run', { problemId: selected.id, query })
      setResult({ kind: 'run', ...r.data })
    } catch (err) {
      setResult({ kind: 'error', error: err.response?.data?.error || 'SQL error' })
    } finally {
      setRunning(false)
    }
  }

  const submitQuery = async () => {
    if (!selected || submitting) return
    if (!getAccessToken()) return toast.error('Please log in to submit SQL solutions')
    setSubmitting(true)
    try {
      const r = await api.post('/api/sql/submit', { problemId: selected.id, query })
      setResult({ kind: 'submit', ...r.data })
      if (r.data.status === 'Accepted') toast.success(`Accepted (${r.data.testsPassed}/${r.data.totalTests} datasets)`)
      else toast.error(r.data.status)
      loadAnalytics()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Submission failed')
    } finally {
      setSubmitting(false)
    }
  }

  const solvedSet = new Set(analytics?.solvedIds || [])
  const filtered = problems.filter((p) => {
    if (difficulty !== 'All' && p.difficulty !== difficulty) return false
    if (search.trim() && !p.title.toLowerCase().includes(search.trim().toLowerCase())) return false
    return true
  })

  return (
    <div className="pt-20 pb-12 min-h-screen bg-nq-bg text-nq-text px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-5">
        {analytics && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl border border-nq-border bg-nq-card text-xs">
              <div className="text-nq-muted">SQL Solved</div>
              <div className="text-lg font-bold text-cyan-700 dark:text-[#22D3EE]">{analytics.solvedCount} / {analytics.totalProblems}</div>
            </div>
            <div className="p-3 rounded-xl border border-nq-border bg-nq-card text-xs">
              <div className="text-nq-muted">Accuracy</div>
              <div className="text-lg font-bold">{analytics.accuracyPercent !== null ? `${analytics.accuracyPercent}%` : '—'}</div>
            </div>
            <div className="p-3 rounded-xl border border-nq-border bg-nq-card text-xs">
              <div className="text-nq-muted">Total Attempts</div>
              <div className="text-lg font-bold">{analytics.totalAttempts}</div>
            </div>
            <div className="p-3 rounded-xl border border-nq-border bg-nq-card text-xs">
              <div className="text-nq-muted">By Difficulty</div>
              <div className="font-semibold mt-1">E:{analytics.byDifficulty?.Easy || 0} · M:{analytics.byDifficulty?.Medium || 0} · H:{analytics.byDifficulty?.Hard || 0}</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <aside className="lg:col-span-3 rounded-xl border border-nq-border bg-nq-card p-3 space-y-2 h-fit max-h-[78vh] overflow-y-auto">
            <div className="flex items-center gap-2 px-1 py-1 text-sm font-bold">
              <Database className="w-4 h-4 text-cyan-700 dark:text-[#22D3EE]" />
              <span>SQL Problems ({filtered.length}/{problems.length})</span>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-nq-muted absolute left-2.5 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SQL..."
                className="w-full pl-8 pr-2 py-1.5 rounded-lg bg-nq-bg border border-slate-300 dark:border-nq-border text-xs"
              />
            </div>
            <div className="flex gap-1 flex-wrap">
              {['All', 'Easy', 'Medium', 'Hard'].map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`px-2 py-0.5 rounded text-[10px] border ${difficulty === d ? 'border-cyan-700 text-cyan-800 bg-cyan-50 font-semibold dark:border-[#22D3EE] dark:text-[#22D3EE] dark:bg-[#22D3EE]/10' : 'border-slate-200 bg-slate-50 text-slate-700 dark:bg-transparent dark:border-nq-border dark:text-nq-muted'}`}
                >
                  {d}
                </button>
              ))}
            </div>
            <div className="space-y-1">
              {filtered.map((p) => (
                <button
                  key={p.id}
                  onClick={() => pickProblem(p)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition-colors ${
                    selected?.id === p.id
                      ? 'bg-cyan-50 border-cyan-300 text-slate-900 dark:bg-[#22D3EE]/15 dark:border-[#22D3EE]/40 dark:text-nq-text'
                      : 'border-transparent hover:bg-nq-surface text-nq-muted'
                  }`}
                >
                  <div className="font-semibold flex items-center justify-between gap-1">
                    <span className="truncate">{p.title}</span>
                    {solvedSet.has(p.id) && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />}
                  </div>
                  <div className="text-[10px] mt-0.5">{p.difficulty} · {(p.topics || []).join(', ')}</div>
                </button>
              ))}
            </div>
          </aside>

          <section className="lg:col-span-9 space-y-4">
            {selected && (
              <>
                <div className="rounded-xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h1 className="text-lg font-extrabold">{selected.title}</h1>
                    <span className="text-[11px] px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-700 dark:border-nq-border dark:bg-nq-surface dark:text-nq-text">{selected.difficulty}</span>
                  </div>
                  <p className="text-xs text-nq-muted">{selected.description}</p>
                  <div className="text-xs font-mono bg-nq-bg border border-slate-200 dark:border-nq-border rounded-lg p-2.5 text-cyan-800 dark:text-[#22D3EE]">
                    Schema: {selected.schemaDescription}
                  </div>
                  {samplePreview.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div className="text-[11px] font-semibold text-nq-muted flex items-center gap-1.5">
                        <Table2 className="w-3.5 h-3.5 text-cyan-700 dark:text-[#22D3EE]" /> Sample Table Preview (Public Dataset)
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {samplePreview.map((tbl) => (
                          <div key={tbl.table} className="rounded-lg border border-slate-200 bg-nq-bg dark:border-nq-border overflow-x-auto p-2 text-[10px]">
                            <div className="font-bold text-cyan-800 dark:text-[#22D3EE] mb-1">{tbl.table}</div>
                            <table className="w-full text-left font-mono">
                              <thead>
                                <tr className="text-nq-muted border-b border-nq-border">
                                  {tbl.columns.map((c) => <th key={c} className="pr-2 py-0.5">{c}</th>)}
                                </tr>
                              </thead>
                              <tbody>
                                {tbl.rows.map((r, i) => (
                                  <tr key={i}>
                                    {tbl.columns.map((c) => <td key={c} className="pr-2 py-0.5">{String(r[c] ?? 'NULL')}</td>)}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <p className="text-[11px] text-nq-subtle">
                    Isolated read-only SQLite worker sandbox (streaming cursor, 1.5s timeout, 200-row / 128KB cap). Public + {selected.hiddenDatasetCount} hidden dataset(s) evaluated on Submit.
                  </p>
                </div>

                <div className="rounded-xl border border-nq-border bg-nq-card overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2 border-b border-nq-border bg-nq-surface">
                    <span className="text-xs font-semibold text-nq-muted">SQL Editor</span>
                    <div className="flex gap-2">
                      <button onClick={runQuery} disabled={running || submitting} className="px-3 py-1.5 rounded bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50">
                        {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                        Run
                      </button>
                      <button onClick={submitQuery} disabled={running || submitting} className="px-3 py-1.5 rounded bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50">
                        {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        Submit
                      </button>
                    </div>
                  </div>
                  <div className="h-56">
                    <Editor height="100%" language="sql" theme="vs-dark" value={query} onChange={(v) => setQuery(v || '')} options={{ minimap: { enabled: false }, fontSize: 13 }} />
                  </div>
                </div>

                {result && (
                  <div className="rounded-xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none p-4 text-xs space-y-2">
                    {result.kind === 'error' ? (
                      <div className="text-rose-800 dark:text-rose-400 font-mono">{result.error}</div>
                    ) : result.kind === 'submit' ? (
                      <div className="flex flex-wrap items-center gap-2 font-bold">
                        {result.status === 'Accepted' ? <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-700 dark:text-rose-400" />}
                        <span>{result.status} — {result.testsPassed}/{result.totalTests} datasets passed</span>
                        {result.executionMs !== undefined && <span className="text-nq-muted font-normal">({result.executionMs}ms)</span>}
                        {result.error && <span className="text-rose-800 dark:text-rose-400 font-normal">({result.error})</span>}
                      </div>
                    ) : (
                      <>
                        <div className={result.matchedSample ? 'text-emerald-800 dark:text-emerald-400 font-semibold' : 'text-amber-800 dark:text-amber-400 font-semibold'}>
                          {result.matchedSample ? 'Matches sample output (submit for hidden datasets)' : 'Output does not match sample output'}
                          {result.truncated ? ' · Truncated at safety cap' : ''}
                        </div>
                        <pre className="bg-nq-bg border border-nq-border rounded p-3 overflow-x-auto font-mono">
                          {JSON.stringify(result.rows, null, 2)}
                        </pre>
                      </>
                    )}
                  </div>
                )}

                {history.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none p-4 space-y-2">
                    <h2 className="text-xs font-bold flex items-center gap-1.5 text-nq-muted">
                      <History className="w-3.5 h-3.5" /> Recent SQL Submissions
                    </h2>
                    <div className="space-y-1 max-h-40 overflow-y-auto text-xs">
                      {history.slice(0, 10).map((s) => (
                        <div key={s._id} className="flex justify-between items-center px-2.5 py-1.5 rounded bg-nq-bg border border-nq-border">
                          <span className="truncate font-medium">{s.problemTitle || s.problemId}</span>
                          <span className={s.status === 'Accepted' ? 'text-emerald-800 dark:text-emerald-400 font-semibold' : 'text-rose-800 dark:text-rose-400'}>
                            {s.status} ({s.passed}/{s.total})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
