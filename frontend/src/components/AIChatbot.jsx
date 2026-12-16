import { useState, useRef, useEffect } from 'react'
import api from '../api'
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
} from 'lucide-react'

export default function AIChatbot({ problemTitle, problemDescription }) {
  const [open, setOpen] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const [language] = useState('English')
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      text: problemTitle
        ? `Hi, I am your **NexQode AI Mentor**.\n\nI see you are working on **"${problemTitle}"**.\n\nAsk for progressive hints, complexity analysis, or edge-case checks anytime.`
        : `Hi, I am your **NexQode AI Mentor**.\n\nAsk me about:\n• Data structures & algorithmic patterns\n• Time & space complexity analysis\n• Step-by-step problem intuition\n• Trees, Graphs, Dynamic Programming, and more.`,
      feedback: null,
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const bottomRef = useRef(null)
  const recognitionRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const speak = (text) => {
    window.speechSynthesis.cancel()
    const clean = text.replace(/[*#`_]/g, '').slice(0, 600)
    const utterance = new SpeechSynthesisUtterance(clean)
    utterance.lang = 'en-US'
    utterance.rate = 0.95
    utterance.pitch = 1
    utterance.onstart = () => setSpeaking(true)
    utterance.onend = () => setSpeaking(false)
    window.speechSynthesis.speak(utterance)
  }

  const stopSpeaking = () => {
    window.speechSynthesis.cancel()
    setSpeaking(false)
  }

  const toggleListening = () => {
    if (listening) {
      recognitionRef.current?.stop()
      setListening(false)
      return
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      alert('Voice input is best supported in Chromium-based browsers.')
      return
    }
    const r = new SR()
    r.lang = 'en-US'
    r.interimResults = false
    r.onstart = () => setListening(true)
    r.onresult = (e) => {
      setInput(e.results[0][0].transcript)
      setListening(false)
    }
    r.onend = () => setListening(false)
    r.onerror = () => setListening(false)
    recognitionRef.current = r
    r.start()
  }

  const send = async (msg) => {
    const userMsg = (msg || input).trim()
    if (!userMsg || loading) return
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', text: userMsg, feedback: null }])
    setLoading(true)
    try {
      const res = await api.post('/ai/chat', {
        message: userMsg,
        problemTitle,
        problemDescription,
        language,
      })
      const reply = res.data.reply
      setMessages((prev) => [...prev, { role: 'ai', text: reply, feedback: null }])
      speak(reply)
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          text: 'AI assistant is temporarily unavailable. Verify your backend connection or AI API keys.',
          feedback: null,
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  const setFeedback = (idx, type) => {
    setMessages((prev) => prev.map((m, i) => (i === idx ? { ...m, feedback: type } : m)))
  }

  const formatText = (text) => {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-[#22D3EE]">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="italic text-slate-300">$1</em>')
      .replace(/`([^`]+)`/g, '<code class="bg-[#0B1017] border border-[#263342] px-1.5 py-0.5 rounded text-[#22D3EE] font-mono text-[11px]">$1</code>')
  }

  const quickPrompts = problemTitle
    ? [
        { label: 'Give me a hint', text: 'Can you give me a subtle hint without spoiling the full solution?' },
        { label: 'Optimal approach', text: 'Explain the optimal approach and intuition for this problem.' },
        { label: 'Time complexity', text: 'What is the target time and space complexity for this problem?' },
        { label: 'Edge cases', text: 'What are the critical edge cases to consider for this problem?' },
      ]
    : [
        { label: 'Binary Search', text: 'Explain the Binary Search pattern and when to use it.' },
        { label: 'DFS vs BFS', text: 'What is the main difference between DFS and BFS in graphs?' },
        { label: 'Dynamic Programming', text: 'How do I identify Dynamic Programming problems?' },
        { label: 'Big O Guide', text: 'Explain Big O time and space complexity with simple examples.' },
      ]

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(!open)
          setMinimized(false)
        }}
        className={`fixed bottom-5 right-5 z-50 w-12 h-12 rounded-xl border border-[#263342] shadow-xl flex items-center justify-center transition-colors ${
          speaking
            ? 'bg-emerald-500 text-[#0B1017]'
            : listening
            ? 'bg-rose-500 text-white'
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
            minimized ? 'w-80 h-14' : 'w-[calc(100vw-2.5rem)] sm:w-[400px] h-[540px] max-h-[82dvh]'
          }`}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 bg-[#111923] border-b border-[#263342] shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#22D3EE] text-[#0B1017] flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" aria-hidden="true" />
            </div>

            <div className="flex-1 min-w-0">
              <h2 className="text-sm font-bold truncate">NexQode AI Mentor</h2>
              <p className="text-[11px] flex items-center gap-1 text-slate-400 truncate">
                {speaking ? (
                  <>
                    <Volume2 className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-400">Speaking response...</span>
                  </>
                ) : listening ? (
                  <>
                    <Mic className="w-3 h-3 text-rose-400" aria-hidden="true" />
                    <span className="text-rose-400">Listening...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3 h-3 text-[#22D3EE]" aria-hidden="true" />
                    <span>Context-aware DSA tutor</span>
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-1">
              {speaking && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  aria-label="Stop audio playback"
                  className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg"
                >
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setMinimized(!minimized)}
                aria-label={minimized ? 'Expand chat' : 'Minimize chat'}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg"
              >
                {minimized ? <ChevronUp className="w-4 h-4" aria-hidden="true" /> : <ChevronDown className="w-4 h-4" aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="p-1.5 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {!minimized && (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className={`flex items-start gap-2 max-w-[88%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          msg.role === 'user'
                            ? 'bg-[#111923] border border-[#263342] text-slate-200'
                            : 'bg-[#22D3EE] text-[#0B1017]'
                        }`}
                      >
                        {msg.role === 'user' ? <User className="w-3.5 h-3.5" aria-hidden="true" /> : <Bot className="w-3.5 h-3.5" aria-hidden="true" />}
                      </div>

                      <div
                        className={`px-3.5 py-2.5 rounded-xl text-xs leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-[#22D3EE] text-[#0B1017] font-medium'
                            : 'bg-[#111923] text-slate-200 border border-[#263342]'
                        }`}
                      >
                        <div
                          className="space-y-1.5 whitespace-pre-wrap break-words"
                          dangerouslySetInnerHTML={{ __html: formatText(msg.text) }}
                        />
                      </div>
                    </div>

                    {msg.role === 'ai' && (
                      <div className="flex items-center gap-2 mt-1 ml-9">
                        <button
                          type="button"
                          onClick={() => speak(msg.text)}
                          aria-label="Read reply aloud"
                          className="p-1 text-slate-500 hover:text-[#22D3EE]"
                        >
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setFeedback(i, 'up')}
                          aria-label="Mark reply helpful"
                          className={`p-1 ${msg.feedback === 'up' ? 'text-emerald-400' : 'text-slate-500 hover:text-emerald-400'}`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setFeedback(i, 'down')}
                          aria-label="Mark reply not helpful"
                          className={`p-1 ${msg.feedback === 'down' ? 'text-rose-400' : 'text-slate-500 hover:text-rose-400'}`}
                        >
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
                      Thinking...
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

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

              <div className="p-3 border-t border-[#263342] flex gap-2 items-end shrink-0 bg-[#111923]">
                <button
                  type="button"
                  onClick={toggleListening}
                  aria-label={listening ? 'Stop voice dictation' : 'Start voice dictation'}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                    listening
                      ? 'bg-rose-500 border-rose-500 text-white'
                      : 'bg-[#0B1017] border-[#263342] text-slate-400 hover:text-white'
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4" aria-hidden="true" /> : <Mic className="w-4 h-4" aria-hidden="true" />}
                </button>

                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder={listening ? 'Listening...' : 'Ask about approach, complexity, or hints...'}
                  rows={1}
                  className="flex-1 bg-[#0B1017] border border-[#263342] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#22D3EE] resize-none max-h-20"
                />

                <button
                  type="button"
                  onClick={() => send()}
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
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
