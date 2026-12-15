import api from '@/lib/axios'
import { markBackendAwake } from './store'
import type { LoginRequest, RegisterRequest, AuthResponse, RawAuthResponse } from './types'

function normalizeAuthResponse(data: RawAuthResponse): AuthResponse {
  if (!data || typeof data.token !== 'string' || !data.token.trim()) {
    throw new Error('Invalid authentication response: missing access token')
  }
  if (data.user && typeof data.user === 'object') {
    return { token: data.token, user: data.user }
  }
  return {
    token: data.token,
    user: {
      email: data.email ?? '',
      fullName: data.fullName ?? 'Manager',
      role: data.role ?? 'MANAGER',
    },
  }
}

export async function login(data: LoginRequest, signal?: AbortSignal): Promise<AuthResponse> {
  const response = await api.post<RawAuthResponse>('/auth/login', data, {
    timeout: 125000,
    signal,
  })
  const normalized = normalizeAuthResponse(response.data)
  markBackendAwake()
  return normalized
}

export async function register(data: RegisterRequest, signal?: AbortSignal): Promise<AuthResponse> {
  const response = await api.post<RawAuthResponse>('/auth/register', data, {
    timeout: 125000,
    signal,
  })
  const normalized = normalizeAuthResponse(response.data)
  markBackendAwake()
  return normalized
}

export async function wakeBackend(signal?: AbortSignal): Promise<boolean> {
  try {
    await api.get('/health', { timeout: 120000, signal })
    markBackendAwake()
    return true
  } catch {
    return false
  }
}
