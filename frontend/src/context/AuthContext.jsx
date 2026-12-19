import { createContext, useContext, useState, useEffect } from 'react'
import api from '../api'

const AuthContext = createContext()

function isJwtExpired(token) {
  try {
    const parts = String(token).split('.')
    if (parts.length !== 3) return true
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
    if (!payload.exp) return false
    return payload.exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const onExpired = () => {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      setUser(null)
      setToken(null)
    }
    window.addEventListener('nq:auth-expired', onExpired)

    const savedToken = localStorage.getItem('token')
    const savedUser = localStorage.getItem('user')
    if (savedToken && savedUser && !isJwtExpired(savedToken)) {
      try {
        setUser(JSON.parse(savedUser))
        setToken(savedToken)
        // Verify active session with backend
        api
          .get('/me')
          .then((res) => {
            if (res.data) {
              const safe = {
                id: res.data._id || res.data.id,
                username: res.data.username,
                email: res.data.email,
                role: res.data.role,
              }
              setUser(safe)
              localStorage.setItem('user', JSON.stringify(safe))
            }
          })
          .catch((err) => {
            if (err.response?.status === 401) onExpired()
          })
      } catch {
        onExpired()
      }
    } else if (savedToken || savedUser) {
      onExpired()
    }
    setLoading(false)

    return () => window.removeEventListener('nq:auth-expired', onExpired)
  }, [])

  const signup = async (username, email, password) => {
    const res = await api.post('/signup', { username, email, password })
    localStorage.setItem('token', res.data.token)
    localStorage.setItem('user', JSON.stringify(res.data.user))
    setToken(res.data.token)
    setUser(res.data.user)
    return res.data
  }

  const login = async (email, password) => {
    const res = await api.post('/login', { email, password })
    localStorage.setItem('token', res.data.token)
    localStorage.setItem('user', JSON.stringify(res.data.user))
    setToken(res.data.token)
    setUser(res.data.user)
    return res.data
  }

  const logout = () => {
    api.post('/logout').catch(() => {})
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
    setToken(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, signup, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
