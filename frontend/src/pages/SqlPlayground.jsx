import { useState, useEffect } from 'react'
import Editor from '@monaco-editor/react'
import toast from 'react-hot-toast'
import { Database, Play, Send, CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import api from '../api'

export default function SqlPlayground() {
  const [problems, setProblems] = useState([])
  const [selected, setSelected] = useState(null)
  const [query, setQuery] = useState('')
  const [running, setRunning] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)

  useEffect(() => {
    api.get('/api/sql/problems').then((r) => {
      const list = r.data?.problems || []
      setProblems(list)
      if (list[0]) {
        setSelected(list[0])
        setQuery(list[0].starterSql || '')
      }
    }).catch(() => toast.error('Failed to load SQL problems'))
  }, [])

  const pickProblem = (p) => {
    setSelected(p)
    setQuery(p.starterSql || '')
    setResult(null)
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
    const token = localStorage.getItem('token')
    if (!token) return toast.error('Please log in to submit SQL solutions')
    setSubmitting(true)
    try {
      const r = await api.post('/api/sql/submit', { problemId: selected.id, query })
      setResult({ kind: 'submit', ...r.data })
      if (r.data.status === 'Accepted') toast.success(`Accepted (${r.data.testsPassed}/${r.data.totalTests} datasets)`)
      else toast.error(r.data.status)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Submission failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="pt-20 pb-12 min-h-screen bg-nq-bg text-nq-text px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
        <aside className="lg:col-span-3 rounded-xl border border-nq-border bg-nq-card p-3 space-y-2 h-fit">
          <div className="flex items-center gap-2 px-2 py-1 text-sm font-bold">
            <Database className="w-4 h-4 text-[#22D3EE]" />
            <span>SQL Playground ({problems.length})</span>
          </div>
          {problems.map((p) => (
            <button
              key={p.id}
              onClick={() => pickProblem(p)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition-colors ${
                selected?.id === p.id
                  ? 'bg-[#22D3EE]/15 border-[#22D3EE]/40 text-white'
                  : 'border-transparent hover:bg-nq-surface text-nq-muted'
              }`}
            >
              <div className="font-semibold">{p.title}</div>
              <div className="text-[10px] mt-0.5">{p.difficulty} · {p.topics.join(', ')}</div>
            </button>
          ))}
        </aside>

        <section className="lg:col-span-9 space-y-4">
          {selected && (
            <>
              <div className="rounded-xl border border-nq-border bg-nq-card p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h1 className="text-lg font-extrabold">{selected.title}</h1>
                  <span className="text-[11px] px-2 py-0.5 rounded border border-nq-border bg-nq-surface">{selected.difficulty}</span>
                </div>
                <p className="text-xs text-nq-muted">{selected.description}</p>
                <div className="text-xs font-mono bg-nq-bg border border-nq-border rounded-lg p-2.5 text-[#22D3EE]">
                  Schema: {selected.schemaDescription}
                </div>
                <p className="text-[11px] text-nq-subtle">
                  Isolated read-only SQLite sandbox (in-memory worker, 1.5s timeout, 200-row cap). Public + {selected.hiddenDatasetCount} hidden dataset(s) evaluated on Submit.
                </p>
              </div>

              <div className="rounded-xl border border-nq-border bg-nq-card overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2 border-b border-nq-border bg-nq-surface">
                  <span className="text-xs font-semibold text-nq-muted">SQL Editor</span>
                  <div className="flex gap-2">
                    <button onClick={runQuery} disabled={running || submitting} className="px-3 py-1.5 rounded bg-slate-700 hover:bg-slate-600 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50">
                      {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                      Run
                    </button>
                    <button onClick={submitQuery} disabled={running || submitting} className="px-3 py-1.5 rounded bg-[#22D3EE] text-[#0B1017] text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50">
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
                <div className="rounded-xl border border-nq-border bg-nq-card p-4 text-xs space-y-2">
                  {result.kind === 'error' ? (
                    <div className="text-rose-300 font-mono">{result.error}</div>
                  ) : result.kind === 'submit' ? (
                    <div className="flex items-center gap-2 font-bold">
                      {result.status === 'Accepted' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-400" />}
                      <span>{result.status} — {result.testsPassed}/{result.totalTests} datasets passed</span>
                      {result.error && <span className="text-rose-300 font-normal">({result.error})</span>}
                    </div>
                  ) : (
                    <>
                      <div className={result.matchedSample ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                        {result.matchedSample ? 'Matches sample output (submit for hidden datasets)' : 'Output does not match sample output'}
                      </div>
                      <pre className="bg-nq-bg border border-nq-border rounded p-3 overflow-x-auto font-mono">
                        {JSON.stringify(result.rows, null, 2)}
                      </pre>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
