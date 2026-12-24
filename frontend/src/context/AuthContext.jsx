import { createContext, useContext, useState, useEffect } from 'react'
import api, { restoreSession } from '../api'
import { setAccessToken, purgeLegacyStorage } from '../utils/session'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)

  const applySession = (data) => {
    setAccessToken(data?.token)
    setToken(data?.token || null)
    setUser(data?.user || null)
  }

  useEffect(() => {
    const onExpired = () => applySession(null)
    window.addEventListener('nq:auth-expired', onExpired)

    purgeLegacyStorage()
    restoreSession()
      .then(applySession)
      .catch(() => applySession(null))
      .finally(() => setLoading(false))

    return () => window.removeEventListener('nq:auth-expired', onExpired)
  }, [])

  const signup = async (username, email, password) => {
    const res = await api.post('/signup', { username, email, password })
    applySession(res.data)
    return res.data
  }

  const login = async (email, password) => {
    const res = await api.post('/login', { email, password })
    applySession(res.data)
    return res.data
  }

  const logout = () => {
    api.post('/logout').catch(() => {})
    applySession(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, signup, login, logout }}>
      {loading ? (
        <div className="min-h-screen flex items-center justify-center bg-nq-bg text-nq-muted text-sm">
          Loading…
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
