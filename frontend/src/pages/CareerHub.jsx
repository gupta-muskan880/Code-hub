import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { Briefcase, Plus, Trash2, ExternalLink } from 'lucide-react'
import api from '../api'
import { getAccessToken } from '../utils/session'
import { safeExternalUrl } from '../utils/url'

const STAGES = ['Saved', 'Applied', 'Assessment', 'Shortlisted', 'Interview', 'Offer', 'Rejected', 'Withdrawn']

export default function CareerHub() {
  const [internships, setInternships] = useState([])
  const [applications, setApplications] = useState([])
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [deadline, setDeadline] = useState('')
  const [stage, setStage] = useState('Saved')
  const [resumeText, setResumeText] = useState('')
  const [targetRole, setTargetRole] = useState('Software Engineer')
  const [resumeConsent, setResumeConsent] = useState(false)
  const [resumeResult, setResumeResult] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)

  const analyzeResume = async (e) => {
    e.preventDefault()
    if (!getAccessToken()) return toast.error('Log in to run skill-gap analysis')
    if (!resumeConsent) return toast.error('Please check the consent box first')
    setAnalyzing(true)
    try {
      const res = await api.post('/api/career/resume-analyze', { resumeText, targetRole, consent: resumeConsent })
      setResumeResult(res.data)
      toast.success('Skill-gap analysis ready (resume text not stored)')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not analyze resume')
    } finally {
      setAnalyzing(false)
    }
  }

  const load = useCallback(async () => {
    try {
      const iRes = await api.get('/api/career/internships')
      setInternships(iRes.data?.internships || [])
    } catch {}
    if (getAccessToken()) {
      try {
        const aRes = await api.get('/api/career/applications')
        setApplications(aRes.data?.applications || [])
      } catch {}
    }
  }, [])

  useEffect(() => { load() }, [load])

  const addApp = async (e) => {
    e.preventDefault()
    if (!getAccessToken()) return toast.error('Log in to track applications')
    try {
      await api.post('/api/career/applications', { company, role, deadline, stage })
      setCompany(''); setRole(''); setDeadline('')
      toast.success('Application added')
      load()
    } catch {
      toast.error('Failed to add application')
    }
  }

  const moveStage = async (id, nextStage) => {
    try {
      await api.patch(`/api/career/applications/${id}`, { stage: nextStage })
      load()
    } catch {
      toast.error('Could not update stage')
    }
  }

  const removeApp = async (id) => {
    try {
      await api.delete(`/api/career/applications/${id}`)
      load()
    } catch {
      toast.error('Could not delete application')
    }
  }

  return (
    <div className="pt-20 pb-16 min-h-screen bg-nq-bg text-nq-text px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-cyan-700 dark:text-[#22D3EE]" /> Career Hub & Application Tracker
          </h1>
          <p className="text-xs text-nq-muted mt-1">No fabricated internships — listings are admin-curated official opportunities. Track your personal applications below.</p>
        </div>

        <form onSubmit={addApp} className="p-4 rounded-xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
          <input required value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company" className="rounded-lg bg-nq-bg border border-slate-300 dark:border-nq-border px-3 py-2 text-xs" />
          <input required value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role (e.g. SWE Intern)" className="rounded-lg bg-nq-bg border border-slate-300 dark:border-nq-border px-3 py-2 text-xs" />
          <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="rounded-lg bg-nq-bg border border-slate-300 dark:border-nq-border px-3 py-2 text-xs" />
          <select value={stage} onChange={(e) => setStage(e.target.value)} className="rounded-lg bg-nq-bg border border-slate-300 dark:border-nq-border px-3 py-2 text-xs">
            {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button type="submit" className="px-4 py-2 rounded-lg bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] text-xs font-bold inline-flex items-center justify-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Track
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {STAGES.map((s) => {
            const items = applications.filter((a) => a.stage === s)
            return (
              <div key={s} className="rounded-xl border border-slate-200 bg-nq-card shadow-sm dark:border-nq-border dark:shadow-none p-3 space-y-2 min-h-[140px]">
                <div className="flex items-center justify-between text-xs font-bold border-b border-nq-border pb-1.5">
                  <span>{s}</span>
                  <span className="text-nq-muted font-mono">{items.length}</span>
                </div>
                {items.map((a) => (
                  <div key={a._id} className="rounded-lg bg-nq-bg border border-slate-200 dark:border-nq-border p-2.5 space-y-1.5 text-xs">
                    <div className="font-bold flex justify-between items-start gap-1">
                      <span>{a.company}</span>
                      <button onClick={() => removeApp(a._id)} className="text-slate-600 hover:text-rose-700 dark:text-slate-500 dark:hover:text-rose-400"><Trash2 className="w-3 h-3" /></button>
                    </div>
                    <div className="text-nq-muted">{a.role}</div>
                    {a.deadline && <div className="text-[10px] text-amber-800 dark:text-amber-300 font-semibold">Due: {a.deadline}</div>}
                    <select value={a.stage} onChange={(e) => moveStage(a._id, e.target.value)} className="w-full rounded bg-nq-card border border-nq-border px-2 py-1 text-[11px]">
                      {STAGES.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            )
          })}
        </div>

        <div className="rounded-xl border border-nq-border bg-nq-card p-5 space-y-3">
          <h2 className="text-sm font-bold">Curated Official Internships ({internships.length})</h2>
          {internships.length === 0 ? (
            <p className="text-xs text-nq-muted">No verified internships published yet. Administrators can publish official HTTPS listings via <code>POST /api/career/internships</code>.</p>
          ) : (
            <div className="space-y-2">
              {internships.map((it) => (
                <div key={it._id} className="flex items-center justify-between p-3 rounded-lg bg-nq-bg border border-nq-border text-xs">
                  <div>
                    <div className="font-bold">{it.company} — {it.role}</div>
                    <div className="text-nq-muted">{it.location} · {it.stipend} · {it.source}</div>
                  </div>
                  {safeExternalUrl(it.applyUrl) ? (
                    <a href={safeExternalUrl(it.applyUrl)} target="_blank" rel="noopener noreferrer" className="text-cyan-700 dark:text-[#22D3EE] font-semibold inline-flex items-center gap-1">
                      Apply <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Consent-Gated Resume Skill-Gap Analyzer (never persisted server-side) */}
        <div className="rounded-xl border border-nq-border bg-nq-card p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold">Resume Skill-Gap Analyzer (Privacy-First)</h2>
            <p className="text-xs text-nq-muted mt-0.5">Deterministic keyword-overlap guide only — NOT an ATS score or hiring probability. Your resume text is never saved.</p>
          </div>
          <form onSubmit={analyzeResume} className="space-y-3">
            <div className="flex flex-wrap gap-3 items-center">
              <select value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="rounded-lg bg-nq-bg border border-nq-border px-3 py-2 text-xs">
                {['Software Engineer', 'Full-Stack Developer', 'Backend Developer', 'Data Analyst', 'DevOps Engineer'].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <label className="text-xs text-nq-muted flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={resumeConsent} onChange={(e) => setResumeConsent(e.target.checked)} />
                I consent to transient in-memory skill extraction (not stored).
              </label>
            </div>
            <textarea
              rows={5}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste plain resume text here..."
              className="w-full rounded-lg bg-nq-bg border border-nq-border px-3 py-2 text-xs"
            />
            <div className="flex gap-2">
              <button disabled={analyzing} type="submit" className="px-4 py-2 rounded-lg bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] text-xs font-bold">
                {analyzing ? 'Analyzing…' : 'Analyze Skill Gaps'}
              </button>
              <button type="button" onClick={() => { setResumeText(''); setResumeResult(null) }} className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-nq-border dark:text-nq-muted text-xs">
                Clear Text
              </button>
            </div>
          </form>
          {resumeResult && (
            <div className="p-4 rounded-lg bg-nq-bg border border-nq-border space-y-3 text-xs">
              <div className="font-bold">Target Keyword Coverage: {resumeResult.keywordCoveragePercent}% ({resumeResult.targetRole})</div>
              <div>
                <span className="text-emerald-800 dark:text-emerald-400 font-semibold">Detected Skills:</span>{' '}
                {resumeResult.extractedSkills?.length ? resumeResult.extractedSkills.join(', ') : 'None matched yet'}
              </div>
              <div>
                <span className="text-amber-800 dark:text-amber-400 font-semibold">Missing Target Skills:</span>{' '}
                {resumeResult.missingSkills?.length
                  ? resumeResult.missingSkills.map((m) => m.skill).join(', ')
                  : 'All target skills matched!'}
              </div>
              {resumeResult.suggestions?.length > 0 && (
                <ul className="list-disc pl-4 space-y-1 text-nq-muted">
                  {resumeResult.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              )}
              <p className="text-[11px] text-nq-muted italic">{resumeResult.disclaimer}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
