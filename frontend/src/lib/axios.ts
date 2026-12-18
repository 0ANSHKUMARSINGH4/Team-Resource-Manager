import axios from 'axios'
import { API_URL } from './constants'
import { useAuthStore } from '@/features/auth/store'
import { useWorkspaceStore } from '@/features/workspace/store'

export const DEMO_TOKEN_PREFIX = 'demo-token-'

export function isDemoSessionToken(token: string | null): boolean {
  return Boolean(token && token.startsWith(DEMO_TOKEN_PREFIX))
}

export function getApiErrorMessage(
  err: unknown,
  fallback: string,
  token: string | null
): string {
  if (isDemoSessionToken(token)) {
    return 'Offline Demo Mode is read-only. Sign in once the backend is online to save changes.'
  }
  const error = err as { response?: { data?: { message?: string }; status?: number } }
  if (error.response?.status === 401) {
    return 'Authentication required. Please sign in again to save changes.'
  }
  if (!error.response) {
    return 'Cannot reach backend server. Please verify the backend service is running and try again.'
  }
  return error.response.data?.message || fallback
}

export const api = axios.create({
  baseURL: API_URL,
  timeout: 65000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(
  (config) => {
    const url = config.url ?? ''
    const isPublicAuthOrHealth =
      url.includes('/health') ||
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/google') ||
      url.includes('/auth/config')
    const token = useAuthStore.getState().token
    const activeWorkspaceId = useWorkspaceStore.getState().activeWorkspaceId
    if (!isPublicAuthOrHealth && token && !isDemoSessionToken(token)) {
      config.headers.Authorization = `Bearer ${token}`
      if (activeWorkspaceId) {
        config.headers['X-Workspace-Id'] = String(activeWorkspaceId)
      }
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
