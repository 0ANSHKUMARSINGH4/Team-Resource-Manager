import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listWorkspaces } from './api'
import { useWorkspaceStore } from './store'
import { useAuthStore } from '@/features/auth/store'
import { isDemoSessionToken } from '@/lib/axios'

export function useTabVisible(): boolean {
  const [visible, setVisible] = useState(() =>
    typeof document === 'undefined' ? true : document.visibilityState === 'visible'
  )

  useEffect(() => {
    const onVisibilityChange = () => {
      setVisible(document.visibilityState === 'visible')
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [])

  return visible
}

export function useActiveWorkspace() {
  const token = useAuthStore((s) => s.token)
  const user = useAuthStore((s) => s.user)
  const isDemo = isDemoSessionToken(token)
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId)
  const setActiveWorkspaceId = useWorkspaceStore((s) => s.setActiveWorkspaceId)

  const query = useQuery({
    queryKey: ['workspaces', user?.email ?? ''],
    queryFn: listWorkspaces,
    enabled: Boolean(token && !isDemo),
    staleTime: 30_000,
  })

  const workspaces = query.data ?? []

  useEffect(() => {
    if (isDemo || workspaces.length === 0) return
    const exists = activeWorkspaceId !== null && workspaces.some((w) => w.id === activeWorkspaceId)
    if (!exists) {
      setActiveWorkspaceId(workspaces[0].id, false)
    }
  }, [activeWorkspaceId, isDemo, setActiveWorkspaceId, workspaces])

  const currentWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0] ?? null,
    [activeWorkspaceId, workspaces]
  )

  const hasWorkspace = isDemo || workspaces.length > 0
  const isAdmin = isDemo || currentWorkspace?.myRole === 'ADMIN'
  const isSystemAdmin = isDemo || user?.role === 'ADMIN' || workspaces.some((w) => w.myRole === 'ADMIN')

  return {
    ...query,
    workspaces,
    currentWorkspace,
    resolvedWorkspaceId: currentWorkspace?.id ?? null,
    hasWorkspace,
    isAdmin,
    canEdit: isAdmin,
    isSystemAdmin,
    isDemo,
  }
}
