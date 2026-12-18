import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from './types'
import { queryClient } from '@/lib/queryClient'
import { useWorkspaceStore } from '@/features/workspace/store'

let lastBackendAwakeAt = 0

export function markBackendAwake(): void {
  lastBackendAwakeAt = Date.now()
}

export function isBackendRecentlyAwake(withinMs = 30000): boolean {
  return lastBackendAwakeAt > 0 && Date.now() - lastBackendAwakeAt < withinMs
}

export interface AuthState {
  token: string | null
  user: User | null
  isAuthenticated: boolean
  login: (token: string, user: User) => void
  logout: () => void
}

function isValidSessionState(state: AuthState): boolean {
  return (
    typeof state.token === 'string' &&
    state.token.trim().length > 0 &&
    Boolean(state.user) &&
    typeof state.user === 'object' &&
    Boolean(state.isAuthenticated)
  )
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      isAuthenticated: false,
      login: (token: string, user: User) => {
        if (typeof token !== 'string' || !token.trim() || !user) {
          return
        }
        useWorkspaceStore.getState().clearWorkspace()
        queryClient.clear()
        set({
          token,
          user,
          isAuthenticated: true,
        })
      },
      logout: () => {
        useWorkspaceStore.getState().clearWorkspace()
        queryClient.clear()
        set({
          token: null,
          user: null,
          isAuthenticated: false,
        })
      },
    }),
    {
      name: 'trm-auth-storage',
      onRehydrateStorage: () => (state, error) => {
        if (error || !state) return
        if ((state.token || state.user || state.isAuthenticated) && !isValidSessionState(state)) {
          state.token = null
          state.user = null
          state.isAuthenticated = false
        }
      },
    }
  )
)
