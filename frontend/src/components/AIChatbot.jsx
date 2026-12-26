import { useState, useRef, useEffect } from 'react'
import api from '../api'
import { useWorkspace } from '../context/WorkspaceContext'
import {
  Bot,
  User,
  Mic,
  MicOff,
  Volume2,
  Send,
  ThumbsUp,
  ThumbsDown,
  Sparkles,
  X,
  ChevronDown,
  ChevronUp,
  Square,
  Bug,
  Eye,
  Lightbulb,
  MessageCircle,
} from 'lucide-react'

// ── Available AI modes ────────────────────────────────────────────────────────
const MODES = [
  {
    id: 'general',
    label: 'Assistant',
    icon: MessageCircle,
    description: 'General DSA help',
    color: 'text-[#22D3EE]',
    activeBg: 'bg-[#22D3EE]/15 border-[#22D3EE]/40',
  },
  {
    id: 'hint',
    label: 'Hint',
    icon: Lightbulb,
    description: 'Progressive hints',
    color: 'text-amber-400',
    activeBg: 'bg-amber-500/15 border-amber-500/40',
  },
  {
    id: 'review',
    label: 'Review',
    icon: Eye,
    description: 'Review your code',
    color: 'text-emerald-400',
    activeBg: 'bg-emerald-500/15 border-emerald-500/40',
  },
  {
    id: 'debug',
    label: 'Debug',
    icon: Bug,
    description: 'Find bugs & errors',
    color: 'text-rose-400',
    activeBg: 'bg-rose-500/15 border-rose-500/40',
  },
]

// Mode-specific placeholder text
const MODE_PLACEHOLDER = {
  general: 'Ask about approach, complexity, or patterns…',
  hint: 'Ask for a hint (I won\'t give the full solution)…',
  review: 'Paste or describe your code for a review…',
  debug: 'Describe your bug, error, or wrong output…',
}

// Mode-specific quick prompts
const getModePrompts = (mode, hasProblem) => {
  if (mode === 'hint') return [
    { label: 'Level 1 hint', text: 'Give me a subtle level 1 hint without spoiling the solution.' },
    { label: 'Level 2 hint', text: 'I need a more detailed hint about the approach.' },
    { label: 'Key insight', text: 'What is the key insight needed to solve this problem?' },
  ]
  if (mode === 'review') return [
    { label: 'Review my code', text: 'Please review the code I pasted for correctness, edge cases, and complexity.' },
    { label: 'Check complexity', text: 'What is the time and space complexity of this code?' },
    { label: 'Spot issues', text: 'Are there any correctness issues or edge cases I am missing?' },
  ]
  if (mode === 'debug') return [
    { label: 'Wrong output', text: 'My code produces the wrong output. Help me find the bug.' },
    { label: 'Runtime error', text: 'I am getting a runtime error. Can you help diagnose it?' },
    { label: 'TLE help', text: 'My solution is timing out. How can I optimize it?' },
  ]
  // general
  if (hasProblem) return [
    { label: 'Optimal approach', text: 'Explain the optimal approach and intuition for this problem.' },
    { label: 'Time complexity', text: 'What is the target time and space complexity for this problem?' },
    { label: 'Edge cases', text: 'What are the critical edge cases to consider?' },
    { label: 'Compare approaches', text: 'What are different ways to solve this problem and their tradeoffs?' },
  ]
  return [
    { label: 'Binary Search', text: 'Explain the Binary Search pattern and when to use it.' },
    { label: 'DFS vs BFS', text: 'What is the main difference between DFS and BFS?' },
    { label: 'DP identify', text: 'How do I identify Dynamic Programming problems?' },
    { label: 'Big O Guide', text: 'Explain Big O time and space complexity with examples.' },
  ]
}

export default function AIChatbot({ problemTitle: propTitle, problemDescription: propDescription }) {
  const { workspace } = useWorkspace()
  const problemTitle = propTitle || workspace?.problemTitle || ''
  const problemDescription = propDescription || workspace?.problemDescription || ''
  const problemId = workspace?.problemId || ''
  const activeLanguage = workspace?.language || ''
  const activeCode = workspace?.code || ''
  const lastVerdict = workspace?.lastVerdict || ''
  const lastError = workspace?.lastError || ''
  const lastOutput = workspace?.lastOutput || ''

  const [open, setOpen]           = useState(false)
  const [minimized, setMinimized] = useState(false)
  const [mode, setMode]           = useState('general')
  const [hintLevel, setHintLevel] = useState(1)
  const [messages, setMessages]   = useState([
    {
      role: 'ai',
      text: problemTitle
        ? `Hi, I am your **NexQode AI Mentor**.\n\nI see you are working on **"${problemTitle}"**.\n\nSelect a mode above, then ask away — hints without spoilers, code review, or debug help.`
        : `Hi, I am your **NexQode AI Mentor**.\n\nSelect a mode above:\n• **Assistant** — general DSA questions\n• **Hint** — progressive hints without full solutions\n• **Review** — analyze your code quality & complexity\n• **Debug** — diagnose errors and wrong outputs`,
      feedback: null,
      mode: 'general',
    },
  ])
  const [input, setInput]         = useState('')
  const [loading, setLoading]     = useState(false)
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking]   = useState(false)
  const bottomRef     = useRef(null)
  const recognitionRef = useRef(null)
  const inputRef      = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Reset hint level when mode changes
  useEffect(() => { if (mode === 'hint') setHintLevel(1) }, [mode])

  const speak = (text) => {
    window.speechSynthesis.cancel()
    const clean = text.replace(/[*#`_]/g, '').slice(0, 600)
    const utterance = new SpeechSynthesisUtterance(clean)
    utterance.lang = 'en-US'; utterance.rate = 0.95; utterance.pitch = 1
    utterance.onstart = () => setSpeaking(true)
    utterance.onend = () => setSpeaking(false)
    window.speechSynthesis.speak(utterance)
  }

  const stopSpeaking = () => { window.speechSynthesis.cancel(); setSpeaking(false) }

  const toggleListening = () => {
    if (listening) { recognitionRef.current?.stop(); setListening(false); return }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) { alert('Voice input is best supported in Chromium-based browsers.'); return }
    const r = new SR()
    r.lang = 'en-US'; r.interimResults = false
    r.onstart = () => setListening(true)
    r.onresult = (e) => { setInput(e.results[0][0].transcript); setListening(false) }
    r.onend = () => setListening(false)
    r.onerror = () => setListening(false)
    recognitionRef.current = r; r.start()
  }

  // Read strictly from active WorkspaceContext — NEVER scan arbitrary localStorage keys.
  const getCurrentCode = () => activeCode || ''

  const send = async (msg) => {
    const userMsg = (msg || input).trim()
    if (!userMsg || loading) return
    setInput('')

    const userCode = (mode === 'review' || mode === 'debug') ? getCurrentCode() : undefined
    const currentHintLevel = mode === 'hint' ? hintLevel : undefined

    setMessages((prev) => [...prev, { role: 'user', text: userMsg, feedback: null, mode }])
    setLoading(true)

    try {
      const payload = {
        message: userMsg,
        mode,
        ...(problemId && { problemId }),
        ...(problemTitle && { problemTitle }),
        ...(problemDescription && { problemDescription }),
        ...(activeLanguage && { programmingLanguage: activeLanguage }),
        ...(lastVerdict && { lastVerdict }),
        ...(lastError && { lastError: String(lastError).slice(0, 800) }),
        ...(lastOutput && { lastOutput: String(lastOutput).slice(0, 400) }),
        ...(userCode && { userCode: userCode.slice(0, 3000) }), // cap at 3KB, never expose hidden tests
        ...(currentHintLevel && { hintLevel: currentHintLevel }),
        language: 'English',
      }

      const res = await api.post('/ai/chat', payload)
      const reply = res.data.reply

      setMessages((prev) => [...prev, { role: 'ai', text: reply, feedback: null, mode }])
      speak(reply)

      // Auto-increment hint level for next hint request
      if (mode === 'hint') setHintLevel(l => Math.min(l + 1, 4))
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          text: 'AI assistant is temporarily unavailable. Please check your connection or API keys.',
          feedback: null,
          mode,
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const setFeedback = (idx, type) => {
    setMessages((prev) => prev.map((m, i) => (i === idx ? { ...m, feedback: type } : m)))
  }

  // Pure JSX inline formatter — avoids dangerouslySetInnerHTML completely.
  const renderFormattedText = (text = '') => {
    const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g
    const parts = String(text).split(tokenRegex)
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return <strong key={idx} className="font-bold text-[#22D3EE]">{part.slice(2, -2)}</strong>
      }
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return (
          <code
            key={idx}
            className="bg-[#0B1017] border border-[#263342] px-1.5 py-0.5 rounded text-[#22D3EE] font-mono text-[11px]"
          >
            {part.slice(1, -1)}
          </code>
        )
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return <em key={idx} className="italic text-slate-300">{part.slice(1, -1)}</em>
      }
      return part
    })
  }

  const currentModeConfig = MODES.find(m => m.id === mode) || MODES[0]
  const quickPrompts = getModePrompts(mode, Boolean(problemTitle))

  return (
    <>
      {/* ── FAB trigger ── */}
      <button
        type="button"
        onClick={() => { setOpen(!open); setMinimized(false) }}
        className={`fixed bottom-5 right-5 z-50 w-12 h-12 rounded-xl border border-[#263342] shadow-xl flex items-center justify-center transition-colors ${
          speaking ? 'bg-emerald-500 text-[#0B1017]'
          : listening ? 'bg-rose-500 text-white'
          : 'bg-[#22D3EE] text-[#0B1017] hover:bg-[#38BDF8]'
        }`}
        aria-label={open ? 'Close NexQode AI Assistant' : 'Open NexQode AI Assistant'}
      >
        {open ? <X className="w-5 h-5" aria-hidden="true" /> : <Bot className="w-5 h-5" aria-hidden="true" />}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="NexQode AI Mentor"
          className={`fixed bottom-20 right-5 z-50 bg-[#0B1017] text-[#F8FAFC] border border-[#263342] rounded-2xl shadow-2xl flex flex-col overflow-hidden ${
            minimized ? 'w-80 h-14' : 'w-[calc(100vw-2.5rem)] sm:w-[420px] h-[580px] max-h-[85dvh]'
          }`}
        >
          {/* ── Header ── */}
          <div className="flex items-center gap-3 px-4 py-3 bg-[#111923] border-b border-[#263342] shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#22D3EE] text-[#0B1017] flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-sm font-bold truncate">NexQode AI Mentor</h2>
              <p className="text-[11px] flex items-center gap-1 text-slate-400 truncate">
                {speaking ? (
                  <><Volume2 className="w-3 h-3 text-emerald-400" aria-hidden="true" /><span className="text-emerald-400">Speaking…</span></>
                ) : listening ? (
                  <><Mic className="w-3 h-3 text-rose-400" aria-hidden="true" /><span className="text-rose-400">Listening…</span></>
                ) : (
                  <><Sparkles className="w-3 h-3 text-[#22D3EE]" aria-hidden="true" /><span className={currentModeConfig.color}>{currentModeConfig.description}</span></>
                )}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {speaking && (
                <button type="button" onClick={stopSpeaking} aria-label="Stop audio" className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg">
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                </button>
              )}
              <button type="button" onClick={() => setMinimized(!minimized)} aria-label={minimized ? 'Expand' : 'Minimize'} className="p-1.5 text-slate-400 hover:text-white rounded-lg">
                {minimized ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="p-1.5 text-slate-400 hover:text-white rounded-lg">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {!minimized && (
            <>
              {/* ── Mode selector ── */}
              <div className="px-3 pt-2.5 pb-2 border-b border-[#263342] bg-[#0E141D] shrink-0">
                <div className="flex gap-1.5" role="tablist" aria-label="AI mode">
                  {MODES.map((m) => {
                    const Icon = m.icon
                    const active = mode === m.id
                    return (
                      <button
                        key={m.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setMode(m.id)}
                        className={`flex-1 flex flex-col items-center gap-0.5 px-1.5 py-1.5 rounded-lg border text-[10px] font-semibold transition-colors ${
                          active
                            ? `${m.activeBg} ${m.color}`
                            : 'border-[#263342] text-slate-500 hover:text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{m.label}</span>
                      </button>
                    )
                  })}
                </div>
                {mode === 'hint' && (
                  <p className="text-[10px] text-slate-500 mt-1.5 text-center">
                    Hint level: <span className="text-amber-400 font-bold">{hintLevel}</span> · Progressive hints, no full solutions
                  </p>
                )}
                {(mode === 'review' || mode === 'debug') && (
                  <p className="text-[10px] text-slate-500 mt-1.5 text-center">
                    {getCurrentCode()
                      ? <span className="text-emerald-400">Editor code detected — will be included automatically</span>
                      : <span>Open a problem to include your code automatically</span>
                    }
                  </p>
                )}
              </div>

              {/* ── Messages ── */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className={`flex items-start gap-2 max-w-[90%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        msg.role === 'user' ? 'bg-[#111923] border border-[#263342] text-slate-200' : 'bg-[#22D3EE] text-[#0B1017]'
                      }`}>
                        {msg.role === 'user' ? <User className="w-3.5 h-3.5" aria-hidden="true" /> : <Bot className="w-3.5 h-3.5" aria-hidden="true" />}
                      </div>
                      <div className={`px-3.5 py-2.5 rounded-xl text-xs leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-[#22D3EE] text-[#0B1017] font-medium'
                          : 'bg-[#111923] text-slate-200 border border-[#263342]'
                      }`}>
                        <div className="space-y-1.5 whitespace-pre-wrap break-words">
                          {renderFormattedText(msg.text)}
                        </div>
                      </div>
                    </div>

                    {msg.role === 'ai' && (
                      <div className="flex items-center gap-2 mt-1 ml-9">
                        <button type="button" onClick={() => speak(msg.text)} aria-label="Read aloud" className="p-1 text-slate-500 hover:text-[#22D3EE]">
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button type="button" onClick={() => setFeedback(i, 'up')} aria-label="Helpful" className={`p-1 ${msg.feedback === 'up' ? 'text-emerald-400' : 'text-slate-500 hover:text-emerald-400'}`}>
                          <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button type="button" onClick={() => setFeedback(i, 'down')} aria-label="Not helpful" className={`p-1 ${msg.feedback === 'down' ? 'text-rose-400' : 'text-slate-500 hover:text-rose-400'}`}>
                          <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {loading && (
                  <div className="flex items-start gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#22D3EE] text-[#0B1017] flex items-center justify-center shrink-0">
                      <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                    <div className="bg-[#111923] border border-[#263342] px-3.5 py-2.5 rounded-xl text-xs text-slate-400">
                      Thinking…
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* ── Quick prompts ── */}
              <div className="px-3 py-2 flex gap-1.5 overflow-x-auto border-t border-[#263342] bg-[#111923] shrink-0">
                {quickPrompts.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => send(p.text)}
                    className="text-[11px] text-slate-300 bg-[#0B1017] border border-[#263342] px-2.5 py-1 rounded-md whitespace-nowrap hover:border-[#22D3EE]/50 hover:text-[#22D3EE] shrink-0"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* ── Input bar ── */}
              <div className="p-3 border-t border-[#263342] flex gap-2 items-end shrink-0 bg-[#111923]">
                <button
                  type="button"
                  onClick={toggleListening}
                  aria-label={listening ? 'Stop voice' : 'Start voice'}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                    listening ? 'bg-rose-500 border-rose-500 text-white' : 'bg-[#0B1017] border-[#263342] text-slate-400 hover:text-white'
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4" aria-hidden="true" /> : <Mic className="w-4 h-4" aria-hidden="true" />}
                </button>

                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder={listening ? 'Listening…' : MODE_PLACEHOLDER[mode]}
                  rows={1}
                  className="flex-1 bg-[#0B1017] border border-[#263342] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#22D3EE] resize-none max-h-20"
                />

                <button
                  type="button"
                  onClick={() => send()}
                  disabled={loading || !input.trim()}
                  aria-label="Send"
                  className="w-9 h-9 bg-[#22D3EE] text-[#0B1017] rounded-lg flex items-center justify-center hover:bg-[#38BDF8] disabled:opacity-30 shrink-0"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  )
}
