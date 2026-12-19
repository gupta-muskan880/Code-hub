import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL ?? ''

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

let refreshPromise = null

// Request Interceptor: Automatically attach token if present
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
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
        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${API_BASE_URL}/auth/refresh`, {}, { withCredentials: true })
            .finally(() => {
              refreshPromise = null
            })
        }
        const refreshRes = await refreshPromise
        const newToken = refreshRes.data?.token
        if (newToken) {
          localStorage.setItem('token', newToken)
          if (refreshRes.data?.user) {
            localStorage.setItem('user', JSON.stringify(refreshRes.data.user))
          }
          original.headers.Authorization = `Bearer ${newToken}`
          return api(original)
        }
      } catch (_) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.dispatchEvent(new Event('nq:auth-expired'))
      }
    }
    return Promise.reject(error)
  }
)

export default api
export { API_BASE_URL }
