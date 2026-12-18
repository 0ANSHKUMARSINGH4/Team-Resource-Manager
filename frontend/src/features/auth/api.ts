import api from '@/lib/axios'
import { isBackendRecentlyAwake, markBackendAwake } from './store'
import type {
  LoginRequest,
  RegisterRequest,
  GoogleAuthRequest,
  AuthConfigResponse,
  AuthResponse,
  RawAuthResponse,
} from './types'

const MAX_WAKE_WAIT_MS = 160000
const HEALTH_PROBE_TIMEOUT_MS = 15000
const WAKE_POLL_INTERVAL_MS = 2000

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      window.clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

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

/**
 * Polls `/health` in short 15s bursts up to 160s so Render cold starts
 * complete without hitting Cloudflare/Render's ~100s single-request proxy cutoff.
 */
export async function wakeBackend(
  signal?: AbortSignal,
  onStatus?: (message: string) => void
): Promise<boolean> {
  if (isBackendRecentlyAwake()) return true

  const startedAt = Date.now()
  let attempt = 0

  while (Date.now() - startedAt < MAX_WAKE_WAIT_MS) {
    if (signal?.aborted) return false
    attempt += 1
    const elapsedSec = Math.round((Date.now() - startedAt) / 1000)
    if (attempt > 1) {
      onStatus?.(
        `Waking cloud backend (attempt ${attempt}, ${elapsedSec}s)...`
      )
    }

    try {
      await api.get('/health', { timeout: HEALTH_PROBE_TIMEOUT_MS, signal })
      markBackendAwake()
      return true
    } catch (err: unknown) {
      const error = err as { code?: string; name?: string }
      if (signal?.aborted || error.code === 'ERR_CANCELED' || error.name === 'CanceledError') {
        return false
      }
      try {
        await sleep(WAKE_POLL_INTERVAL_MS, signal)
      } catch {
        return false
      }
    }
  }

  return false
}

async function authenticateWithWake<TReq>(
  endpoint: string,
  payload: TReq,
  statusText: string,
  signal?: AbortSignal,
  onStatus?: (message: string) => void
): Promise<AuthResponse> {
  if (!isBackendRecentlyAwake()) {
    const awake = await wakeBackend(signal, onStatus)
    if (!awake && !signal?.aborted) {
      throw new Error('Backend server is still starting up. Please retry in a few seconds.')
    }
  }

  onStatus?.(statusText)
  const response = await api.post<RawAuthResponse>(endpoint, payload, {
    timeout: 30000,
    signal,
  })
  const normalized = normalizeAuthResponse(response.data)
  markBackendAwake()
  return normalized
}

export function login(
  data: LoginRequest,
  signal?: AbortSignal,
  onStatus?: (message: string) => void
): Promise<AuthResponse> {
  return authenticateWithWake('/auth/login', data, 'Verifying credentials with backend...', signal, onStatus)
}

export function register(
  data: RegisterRequest,
  signal?: AbortSignal,
  onStatus?: (message: string) => void
): Promise<AuthResponse> {
  return authenticateWithWake('/auth/register', data, 'Creating your account...', signal, onStatus)
}

export function loginWithGoogle(
  data: GoogleAuthRequest,
  signal?: AbortSignal,
  onStatus?: (message: string) => void
): Promise<AuthResponse> {
  return authenticateWithWake('/auth/google', data, 'Signing in with Google...', signal, onStatus)
}

let cachedAuthConfigPromise: Promise<AuthConfigResponse> | null = null

export function getAuthConfig(signal?: AbortSignal): Promise<AuthConfigResponse> {
  if (!cachedAuthConfigPromise) {
    cachedAuthConfigPromise = api
      .get<AuthConfigResponse>('/auth/config', { timeout: 25000, signal })
      .then((res) => {
        markBackendAwake()
        return res.data
      })
      .catch((err) => {
        cachedAuthConfigPromise = null
        throw err
      })
  }
  return cachedAuthConfigPromise
}

export async function deleteAccount(signal?: AbortSignal): Promise<void> {
  if (!isBackendRecentlyAwake()) {
    const awake = await wakeBackend(signal)
    if (!awake && !signal?.aborted) {
      throw new Error('Backend server is still waking up. Please retry in a few seconds.')
    }
  }
  await api.delete('/auth/account', { timeout: 30000, signal })
  markBackendAwake()
}
