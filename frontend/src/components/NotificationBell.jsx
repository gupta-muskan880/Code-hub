import { useState, useEffect, useRef } from 'react'
import { Bell, Trophy, Zap } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

const API = 'http://localhost:5000'

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

function NotifIcon({ type }) {
  if (type === 'rank_update') return <Trophy className="w-4 h-4 text-yellow-400" />
  if (type === 'contest_started' || type === 'contest_ended') return <Zap className="w-4 h-4 text-nx-cyan" />
  return <Bell className="w-4 h-4 text-nx-muted" />
}

export default function NotificationBell() {
  const { user, token } = useAuth()
  const navigate = useNavigate()
  const wrapperRef = useRef(null)

  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const authHeader = { headers: { Authorization: `Bearer ${token}` } }

  function fetchUnreadCount() {
    if (!user || !token) return
    axios
      .get(`${API}/api/notifications/unread-count`, authHeader)
      .then(res => setUnreadCount(res.data.count ?? 0))
      .catch(() => {})
  }

  function fetchNotifications() {
    if (!user || !token) return
    setLoading(true)
    axios
      .get(`${API}/api/notifications`, authHeader)
      .then(res => setNotifications(Array.isArray(res.data) ? res.data : []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  // Initial fetch + polling for unread count
  useEffect(() => {
    if (!user || !token) return
    fetchUnreadCount()
    fetchNotifications()
    const interval = setInterval(fetchUnreadCount, 60000)
    return () => clearInterval(interval)
  }, [user, token])

  // Fetch full list when dropdown opens
  useEffect(() => {
    if (open) fetchNotifications()
  }, [open])

  // Outside-click handler
  useEffect(() => {
    function handleMouseDown(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleMouseDown)
    return () => document.removeEventListener('mousedown', handleMouseDown)
  }, [])

  function handleMarkAllRead() {
    axios
      .put(`${API}/api/notifications/read-all`, {}, authHeader)
      .then(() => {
        fetchNotifications()
        fetchUnreadCount()
      })
      .catch(() => {})
  }

  function handleNotifClick(notif) {
    axios
      .put(`${API}/api/notifications/${notif._id}/read`, {}, authHeader)
      .catch(() => {})
    setOpen(false)
    if (notif.link) navigate(notif.link)
  }

  if (!user) return null

  return (
    <div className="relative" ref={wrapperRef}>
      {/* Bell button */}
      <button
        onClick={() => setOpen(v => !v)}
        aria-label="Notifications"
        className="relative w-8 h-8 rounded-lg border border-nx-border flex items-center justify-center text-nx-muted hover:text-nx-text transition-colors"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      <div
        className={`absolute right-0 mt-2 w-80 bg-nx-card border border-nx-border rounded-xl shadow-xl z-50 transition-all duration-200 ${
          open ? 'opacity-100 scale-100 pointer-events-auto' : 'opacity-0 scale-95 pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-nx-border">
          <span className="text-sm font-semibold text-nx-text font-display">Notifications</span>
          {notifications.some(n => !n.read) && (
            <button
              onClick={handleMarkAllRead}
              className="text-xs text-nx-cyan hover:underline"
            >
              Mark all read
            </button>
          )}
        </div>

        {/* Body */}
        <div className="max-h-72 overflow-y-auto">
          {loading && (
            <div className="px-4 py-6 text-center text-nx-muted text-xs">Loading…</div>
          )}

          {!loading && notifications.length === 0 && (
            <div className="px-4 py-8 flex flex-col items-center gap-2 text-center">
              <Bell className="w-8 h-8 text-nx-border" />
              <p className="text-nx-muted text-sm">No notifications yet</p>
            </div>
          )}

          {!loading && notifications.map(notif => (
            <button
              key={notif._id}
              onClick={() => handleNotifClick(notif)}
              className="w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-white/5 transition-colors border-b border-nx-border/50 last:border-0"
            >
              <div className="mt-0.5 flex-shrink-0">
                <NotifIcon type={notif.type} />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-xs leading-snug ${notif.read ? 'text-nx-muted' : 'text-nx-text font-medium'}`}>
                  {notif.message}
                </p>
                <p className="text-[10px] text-nx-muted mt-0.5">{timeAgo(notif.createdAt)}</p>
              </div>
              {!notif.read && (
                <span className="mt-1.5 w-2 h-2 bg-blue-400 rounded-full flex-shrink-0" />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
