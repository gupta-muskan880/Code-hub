import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { BookOpen, Calculator, CheckCircle2, XCircle } from 'lucide-react'
import api from '../api'

export default function PracticeLabs() {
  const [lab, setLab] = useState('cs')
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)

  useEffect(() => {
    setAnswers({})
    setResult(null)
    const url = lab === 'cs' ? '/api/labs/cs/questions' : '/api/labs/aptitude/questions'
    api.get(url).then((r) => setQuestions(r.data?.questions || [])).catch(() => setQuestions([]))
  }, [lab])

  const submitQuiz = async () => {
    const token = localStorage.getItem('token')
    if (!token) return toast.error('Please log in to submit quizzes')
    if (Object.keys(answers).length === 0) return toast.error('Answer at least one question first')
    try {
      const url = lab === 'cs' ? '/api/labs/cs/submit' : '/api/labs/aptitude/submit'
      const r = await api.post(url, { answers })
      setResult(r.data)
      toast.success(`Scored ${r.data.score}/${r.data.total}`)
    } catch {
      toast.error('Failed to score quiz')
    }
  }

  return (
    <div className="pt-20 pb-16 min-h-screen bg-nq-bg text-nq-text px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold">CS Fundamentals & Aptitude Labs</h1>
            <p className="text-xs text-nq-muted mt-1">Server-side scoring — answer keys and explanations stay hidden until submission.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setLab('cs')} className={`px-3.5 py-2 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 ${lab === 'cs' ? 'bg-[#22D3EE]/15 border-[#22D3EE]/40 text-[#22D3EE]' : 'bg-nq-card border-nq-border text-nq-muted'}`}>
              <BookOpen className="w-3.5 h-3.5" /> CS Fundamentals
            </button>
            <button onClick={() => setLab('aptitude')} className={`px-3.5 py-2 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 ${lab === 'aptitude' ? 'bg-[#8B5CF6]/15 border-[#8B5CF6]/40 text-violet-300' : 'bg-nq-card border-nq-border text-nq-muted'}`}>
              <Calculator className="w-3.5 h-3.5" /> Aptitude & Reasoning
            </button>
          </div>
        </div>

        {result && (
          <div className="p-4 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 text-sm font-bold">
            Quiz Result: {result.score} / {result.total} correct
          </div>
        )}

        <div className="space-y-4">
          {questions.map((q, idx) => {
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
                          ? 'bg-[#22D3EE]/20 border-[#22D3EE] text-white'
                          : 'bg-nq-bg border-nq-border text-nq-muted hover:text-white'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {evalRow && (
                  <div className={`text-xs flex items-start gap-2 pt-2 border-t border-nq-border ${evalRow.isCorrect ? 'text-emerald-400' : 'text-rose-300'}`}>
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
