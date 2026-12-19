import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import {
  MessageSquare,
  Send,
  User as UserIcon,
  Trash2,
  MessageCircle,
  Clock,
  LogIn,
} from 'lucide-react'

const getColor = (username) => {
  const colors = ['text-cyan-400', 'text-purple-400', 'text-emerald-400', 'text-amber-400', 'text-pink-400', 'text-blue-400']
  return colors[(username?.charCodeAt(0) || 0) % colors.length]
}

const timeAgo = (date) => {
  const diff = (Date.now() - new Date(date)) / 1000
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export default function Discussion({ problemId }) {
  const { user, token } = useAuth()
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null)

  // Identity comes from the verified JWT (server-derived); never a local handle.
  const userId = user?.id || null

  useEffect(() => {
    if (!problemId) return
    setLoading(true)
    setMessages([])
    api.get(`/api/message/${problemId}`)
      .then(r => setMessages(Array.isArray(r.data) ? r.data : []))
      .catch(() => setMessages([]))
      .finally(() => setLoading(false))
  }, [problemId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async (e) => {
    e.preventDefault()
    if (!text.trim() || !token) return
    setSending(true)
    try {
      const res = await api.post('/api/message', { problemId, text: text.trim() })
      setMessages(prev => [...prev, res.data])
      setText('')
    } catch (err) {
      const status = err.response?.status
      if (status === 401) toast.error('Please log in to post in this discussion.')
      else toast.error('Could not post your message. Please try again.')
    } finally {
      setSending(false)
    }
  }

  const deleteMsg = async (id) => {
    try {
      await api.delete(`/api/message/${id}`)
      setMessages(prev => prev.filter(m => m._id !== id))
      toast.success('Message deleted')
    } catch (err) {
      const status = err.response?.status
      if (status === 401) toast.error('Please log in to manage your messages.')
      else if (status === 403) toast.error('You can only delete your own messages.')
      else if (status === 404) toast.error('That message no longer exists.')
      else toast.error('Could not delete the message.')
    }
  }

  return (
    <div className="bg-[#161b22]/90 border border-slate-800 rounded-3xl overflow-hidden shadow-xl backdrop-blur-md">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-900/50">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-white font-bold text-sm">Community Discussion</h3>
            <p className="text-[11px] text-slate-400">Share intuitions, optimizations, and questions</p>
          </div>
          <span className="text-xs font-mono font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-2 py-0.5 rounded-full ml-1">
            {messages.length}
          </span>
        </div>

        {token && user ? (
          <div className="flex items-center gap-2 bg-slate-950/60 border border-slate-800 px-3 py-1.5 rounded-xl">
            <UserIcon className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
            <span className={`text-xs font-semibold ${getColor(user.username)}`}>{user.username}</span>
          </div>
        ) : (
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/30 px-3 py-1.5 rounded-xl hover:bg-cyan-500/20 transition"
          >
            <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Log in to post</span>
          </Link>
        )}
      </div>

      {/* Messages List */}
      <div className="h-72 overflow-y-auto p-5 space-y-4 scrollbar-thin">
        {loading && (
          <div className="flex flex-col items-center justify-center h-full gap-2">
            <div className="w-6 h-6 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
            <div className="text-slate-500 text-xs">Loading thread...</div>
          </div>
        )}

        {!loading && messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-8">
            <div className="w-12 h-12 rounded-2xl bg-slate-800/60 flex items-center justify-center text-slate-500 mb-2">
              <MessageCircle className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="text-slate-400 text-sm font-semibold">No comments posted yet</p>
            <p className="text-slate-500 text-xs mt-1">
              {token ? 'Be the first developer to share your insight or approach!' : 'Log in and be the first to share your approach.'}
            </p>
          </div>
        )}

        {messages.map((msg) => {
          const own = userId && String(msg.userId) === String(userId)
          return (
            <div key={msg._id} className={`flex gap-3 group ${own ? 'flex-row-reverse' : ''}`}>
              <div className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center flex-shrink-0">
                <UserIcon className={`w-4 h-4 ${getColor(msg.username)}`} aria-hidden="true" />
              </div>
              <div className={`max-w-[80%] ${own ? 'items-end' : 'items-start'} flex flex-col`}>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs font-semibold ${getColor(msg.username)}`}>{msg.username}</span>
                  <span className="text-slate-500 text-[10px] flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" aria-hidden="true" />
                    <span>{timeAgo(msg.createdAt)}</span>
                  </span>
                </div>
                <div className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                  own
                    ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-400/30 text-white rounded-tr-sm'
                    : 'bg-slate-900/90 border border-slate-800 text-slate-200 rounded-tl-sm'
                }`}>
                  {msg.text}
                </div>
                {own && (
                  <button
                    onClick={() => deleteMsg(msg._id)}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-400 mt-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    <span>delete</span>
                  </button>
                )}
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input Form */}
      <div className="border-t border-slate-800 p-4 bg-slate-950/60">
        {token ? (
          <>
            <form onSubmit={send} className="flex gap-2 items-end">
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e) } }}
                placeholder="Share your approach, complexity insight, or question..."
                rows={1}
                className="flex-1 bg-slate-900 border border-slate-700/80 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 resize-none transition max-h-24"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="w-10 h-10 bg-gradient-to-tr from-cyan-400 to-blue-500 rounded-xl flex items-center justify-center text-slate-950 font-bold hover:opacity-95 transition disabled:opacity-30 flex-shrink-0 shadow-md shadow-cyan-500/20 cursor-pointer"
                aria-label="Post message"
              >
                <Send className="w-4 h-4 fill-current" aria-hidden="true" />
              </button>
            </form>
            <p className="text-slate-500 text-[10px] mt-2">
              Press <kbd className="px-1 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">Enter</kbd> to submit · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">Shift + Enter</kbd> for line break
            </p>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 py-2">
            <p className="text-slate-400 text-xs">Posting and deleting messages requires an account.</p>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-xl bg-[#22D3EE] text-[#0B1017] hover:bg-[#38BDF8]"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Log in to join the discussion</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
