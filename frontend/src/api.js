import axios from 'axios'
import { getAccessToken, setAccessToken, refreshSession } from './utils/session'

const API_BASE_URL = import.meta.env.VITE_API_URL ?? ''

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

export const restoreSession = () =>
  refreshSession(() =>
    axios
      .post(`${API_BASE_URL}/auth/refresh`, {}, { withCredentials: true, timeout: 8000 })
      .then((res) => res.data)
  )

// Request Interceptor: Automatically attach token if present
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response Interceptor: Single rotating refresh attempt on 401, then clean expiry event
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const status = error.response?.status
    const url = original?.url || ''
    const isAuthRoute = url.includes('/login') || url.includes('/signup') || url.includes('/auth/refresh') || url.includes('/logout')

    if (status === 401 && original && !original._retry && !isAuthRoute) {
      original._retry = true
      try {
        const data = await restoreSession()
        if (data?.token) {
          original.headers.Authorization = `Bearer ${data.token}`
          return api(original)
        }
      } catch (refreshError) {
        // A network or server hiccup is not a sign-out.
        if (refreshError.response?.status === 401) {
          setAccessToken(null)
          window.dispatchEvent(new Event('nq:auth-expired'))
        }
      }
    }
    return Promise.reject(error)
  }
)

export default api
export { API_BASE_URL }
