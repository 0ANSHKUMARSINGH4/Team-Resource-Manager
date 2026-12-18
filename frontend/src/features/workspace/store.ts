import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { queryClient } from '@/lib/queryClient'

interface WorkspaceState {
  activeWorkspaceId: number | null
  setActiveWorkspaceId: (id: number | null, invalidate?: boolean) => void
  clearWorkspace: () => void
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      activeWorkspaceId: null,
      setActiveWorkspaceId: (id, invalidate = true) => {
        const previous = get().activeWorkspaceId
        if (previous === id) return
        set({ activeWorkspaceId: id })
        if (invalidate && previous !== null) {
          queryClient.invalidateQueries()
        }
      },
      clearWorkspace: () => {
        set({ activeWorkspaceId: null })
      },
    }),
    {
      name: 'trm-workspace-storage',
    }
  )
)
