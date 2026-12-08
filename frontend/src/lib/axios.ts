import axios from 'axios'
import { API_URL } from './constants'
import { useAuthStore } from '@/features/auth/store'

export const DEMO_TOKEN_PREFIX = 'demo-token-'

export function isDemoSessionToken(token: string | null): boolean {
  return Boolean(token && token.startsWith(DEMO_TOKEN_PREFIX))
}

export const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token
    if (token && !isDemoSessionToken(token)) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentToken = useAuthStore.getState().token
      const path = window.location.pathname
      // Avoid hard browser reload loops on auth pages or intentional offline demo sessions
      if (!isDemoSessionToken(currentToken) && path !== '/login' && path !== '/register') {
        useAuthStore.getState().logout()
      }
    }
    return Promise.reject(error)
  }
)

export default api
