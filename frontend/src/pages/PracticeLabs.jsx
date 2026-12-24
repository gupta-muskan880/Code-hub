import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { BookOpen, Calculator, CheckCircle2, XCircle, Sparkles, History } from 'lucide-react'
import api from '../api'
import { getAccessToken } from '../utils/session'

export default function PracticeLabs() {
  const [lab, setLab] = useState('cs')
  const [modules, setModules] = useState([])
  const [topics, setTopics] = useState([])
  const [selectedFilter, setSelectedFilter] = useState('All')
  const [questions, setQuestions] = useState([])
  const [formulas, setFormulas] = useState([])
  const [showFormulas, setShowFormulas] = useState(false)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [attempts, setAttempts] = useState([])
  const [weakTopics, setWeakTopics] = useState([])

  const loadHistory = useCallback(() => {
    if (!getAccessToken()) return
    api.get(`/api/labs/attempts/me?lab=${lab}`).then((r) => {
      setAttempts(r.data?.attempts || [])
      setWeakTopics(r.data?.weakTopics || [])
    }).catch(() => {})
  }, [lab])

  useEffect(() => {
    setAnswers({})
    setResult(null)
    setSelectedFilter('All')
    if (lab === 'cs') {
      api.get('/api/labs/cs/modules').then((r) => setModules(r.data?.modules || [])).catch(() => {})
      api.get('/api/labs/cs/questions').then((r) => setQuestions(r.data?.questions || [])).catch(() => setQuestions([]))
    } else {
      api.get('/api/labs/aptitude/questions').then((r) => {
        setTopics(r.data?.topics || [])
        setFormulas(r.data?.formulas || [])
        setQuestions(r.data?.questions || [])
      }).catch(() => setQuestions([]))
    }
    loadHistory()
  }, [lab, loadHistory])

  const submitQuiz = async () => {
    if (!getAccessToken()) return toast.error('Please log in to submit quizzes')
    if (Object.keys(answers).length === 0) return toast.error('Answer at least one question first')
    try {
      const url = lab === 'cs' ? '/api/labs/cs/submit' : '/api/labs/aptitude/submit'
      const r = await api.post(url, { answers, moduleOrTopic: selectedFilter })
      setResult(r.data)
      toast.success(`Scored ${r.data.score}/${r.data.total} (${r.data.percentage}%)`)
      loadHistory()
    } catch {
      toast.error('Failed to score quiz')
    }
  }

  const visible = selectedFilter === 'All'
    ? questions
    : questions.filter((q) => (q.module || q.topic) === selectedFilter)

  return (
    <div className="pt-20 pb-16 min-h-screen bg-nq-bg text-nq-text px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold">CS Fundamentals & Aptitude Labs</h1>
            <p className="text-xs text-nq-muted mt-1">
              10 CS modules (165 questions) & 15 Aptitude topics (150 questions) · Answer keys stay hidden until submission.
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setLab('cs')} className={`px-3.5 py-2 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 ${lab === 'cs' ? 'bg-[#22D3EE]/15 border-[#22D3EE]/40 text-[#22D3EE]' : 'bg-nq-card border-nq-border text-nq-muted'}`}>
              <BookOpen className="w-3.5 h-3.5" /> CS Fundamentals (165)
            </button>
            <button onClick={() => setLab('aptitude')} className={`px-3.5 py-2 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 ${lab === 'aptitude' ? 'bg-[#8B5CF6]/15 border-[#8B5CF6]/40 text-violet-300' : 'bg-nq-card border-nq-border text-nq-muted'}`}>
              <Calculator className="w-3.5 h-3.5" /> Aptitude & Reasoning (150)
            </button>
          </div>
        </div>

        {/* Filter chips */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedFilter('All')}
            className={`px-2.5 py-1 rounded-lg text-xs border ${selectedFilter === 'All' ? 'border-[#22D3EE] text-[#22D3EE] bg-[#22D3EE]/10' : 'border-nq-border bg-nq-card text-nq-muted'}`}
          >
            All ({questions.length})
          </button>
          {(lab === 'cs' ? modules.map((m) => m.id || m.label) : topics).map((name) => (
            <button
              key={name}
              onClick={() => setSelectedFilter(name)}
              className={`px-2.5 py-1 rounded-lg text-xs border ${selectedFilter === name ? 'border-[#22D3EE] text-[#22D3EE] bg-[#22D3EE]/10' : 'border-nq-border bg-nq-card text-nq-muted'}`}
            >
              {name}
            </button>
          ))}
          {lab === 'aptitude' && formulas.length > 0 && (
            <button
              onClick={() => setShowFormulas((v) => !v)}
              className="ml-auto px-3 py-1 rounded-lg text-xs border border-amber-500/40 bg-amber-500/10 text-amber-300 inline-flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" /> {showFormulas ? 'Hide' : 'Formula Sheet'}
            </button>
          )}
        </div>

        {showFormulas && lab === 'aptitude' && (
          <div className="grid sm:grid-cols-2 gap-2.5 p-4 rounded-xl border border-amber-500/30 bg-nq-card">
            {formulas.map((f) => (
              <div key={f.topic} className="p-2.5 rounded-lg bg-nq-bg border border-nq-border text-xs">
                <div className="font-bold text-amber-300">{f.topic}</div>
                <div className="font-mono text-[11px] text-nq-muted mt-0.5">{f.formula}</div>
              </div>
            ))}
          </div>
        )}

        {weakTopics.length > 0 && (
          <div className="p-4 rounded-xl border border-nq-border bg-nq-card space-y-2">
            <div className="text-xs font-bold text-nq-muted flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" /> Your Topic Accuracy ({attempts.length} saved attempts)
            </div>
            <div className="flex flex-wrap gap-2">
              {weakTopics.slice(0, 6).map((wt) => (
                <span key={wt.topic} className={`px-2.5 py-1 rounded-full text-[11px] border ${wt.accuracy < 60 ? 'border-rose-500/40 text-rose-400 bg-rose-500/10' : 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'}`}>
                  {wt.topic}: {wt.accuracy}% ({wt.correct}/{wt.total})
                </span>
              ))}
            </div>
          </div>
        )}

        {result && (
          <div className="p-4 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 text-sm font-bold">
            Quiz Result: {result.score} / {result.total} correct ({result.percentage}%)
          </div>
        )}

        <div className="space-y-4">
          {visible.map((q, idx) => {
            const evalRow = result?.results?.find((r) => r.id === q.id)
            return (
              <div key={q.id} className="p-5 rounded-xl border border-nq-border bg-nq-card space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold">{idx + 1}. {q.prompt}</p>
                  <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-nq-surface border border-nq-border text-nq-muted shrink-0">
                    {q.module || q.topic}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oi) => (
                    <button
                      key={oi}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                      className={`text-left px-3 py-2 rounded-lg text-xs border transition-colors ${
                        answers[q.id] === oi
                          ? 'bg-[#22D3EE]/20 border-[#22D3EE] text-nq-text font-medium'
                          : 'bg-nq-bg border-nq-border text-nq-muted hover:text-nq-text'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {evalRow && (
                  <div className={`text-xs flex items-start gap-2 pt-2 border-t border-nq-border ${evalRow.isCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {evalRow.isCorrect ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                    <span>{evalRow.isCorrect ? 'Correct! ' : `Correct answer: ${q.options[evalRow.correctIndex]}. `}{evalRow.explanation}</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <button onClick={submitQuiz} className="px-5 py-2.5 rounded-lg bg-[#22D3EE] text-[#0B1017] text-xs font-bold hover:bg-[#38BDF8]">
          Submit Answers for Server-Side Scoring
        </button>
      </div>
    </div>
  )
}
