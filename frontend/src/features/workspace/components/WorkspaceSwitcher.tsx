import React, { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Building2, Check, ChevronDown, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { listWorkspaces, createWorkspace } from '../api'
import { useWorkspaceStore } from '../store'
import { useAuthStore } from '@/features/auth/store'
import { getApiErrorMessage, isDemoSessionToken } from '@/lib/axios'
import { queryClient } from '@/lib/queryClient'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

export const WorkspaceSwitcher: React.FC = () => {
  const token = useAuthStore((s) => s.token)
  const user = useAuthStore((s) => s.user)
  const isDemo = isDemoSessionToken(token)
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId)
  const setActiveWorkspaceId = useWorkspaceStore((s) => s.setActiveWorkspaceId)

  const [isOpen, setIsOpen] = useState(false)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [teamName, setTeamName] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  const { data: workspaces = [] } = useQuery({
    queryKey: ['workspaces', user?.email ?? ''],
    queryFn: listWorkspaces,
    enabled: Boolean(token && !isDemo),
    staleTime: 30_000,
  })

  useEffect(() => {
    if (isDemo || workspaces.length === 0) return
    const exists = activeWorkspaceId !== null && workspaces.some((w) => w.id === activeWorkspaceId)
    if (!exists) {
      setActiveWorkspaceId(workspaces[0].id, false)
    }
  }, [activeWorkspaceId, isDemo, setActiveWorkspaceId, workspaces])

  useEffect(() => {
    if (!isOpen) return
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [isOpen])

  const createMutation = useMutation({
    mutationFn: (name: string) => createWorkspace(name),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] })
      setActiveWorkspaceId(created.id, true)
      setIsCreateOpen(false)
      setTeamName('')
      toast.success(`Team workspace "${created.name}" created!`)
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to create team workspace.', token))
    },
  })

  if (isDemo) {
    return (
      <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs font-semibold text-amber-800 dark:text-amber-200">
        <Building2 size={14} />
        <span className="max-w-[120px] truncate">Demo Workspace</span>
      </div>
    )
  }

  const currentWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0]

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = teamName.trim()
    if (trimmed.length < 2) {
      toast.error('Team name must be at least 2 characters.')
      return
    }
    createMutation.mutate(trimmed)
  }

  return (
    <>
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-indigo-50/80 dark:bg-slate-700/80 hover:bg-indigo-100/80 dark:hover:bg-slate-600 border border-indigo-200/70 dark:border-slate-600 text-xs font-semibold text-gray-800 dark:text-slate-100 transition-colors cursor-pointer"
          title="Switch workspace or create a team"
        >
          <Building2 size={14} className="text-primary dark:text-indigo-400 shrink-0" />
          <span className="max-w-[110px] sm:max-w-[150px] truncate">
            {currentWorkspace?.name || 'Workspace'}
          </span>
          {currentWorkspace?.myRole === 'ADMIN' && (
            <span className="hidden md:inline-block px-1.5 py-0.5 rounded bg-primary/15 text-primary dark:text-indigo-300 text-[10px] font-bold">
              ADMIN
            </span>
          )}
          <ChevronDown size={13} className="text-gray-400 shrink-0" />
        </button>

        {isOpen && (
          <div className="absolute right-0 top-11 w-64 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-gray-100 dark:border-slate-700 py-2 z-50">
            <div className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-400">
              Your Workspaces
            </div>
            <div className="max-h-60 overflow-y-auto">
              {workspaces.map((ws) => {
                const isActive = ws.id === currentWorkspace?.id
                return (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => {
                      setIsOpen(false)
                      setActiveWorkspaceId(ws.id, true)
                      toast.info(`Switched to ${ws.name}`)
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-gray-50 dark:hover:bg-slate-700/60 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-800 dark:text-white truncate">
                        {ws.name}
                      </p>
                      <p className="text-[11px] text-gray-500 dark:text-slate-400">
                        {ws.myRole} • {ws.memberCount} {ws.memberCount === 1 ? 'member' : 'members'}
                      </p>
                    </div>
                    {isActive && <Check size={15} className="text-primary shrink-0" />}
                  </button>
                )
              })}
            </div>
            <div className="border-t border-gray-100 dark:border-slate-700 mt-1.5 pt-1.5 px-2">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false)
                  setIsCreateOpen(true)
                }}
                className="w-full px-2.5 py-2 rounded-lg text-xs font-bold text-primary dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-700/60 flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Plus size={14} /> Create New Team
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={isCreateOpen}
        onClose={() => !createMutation.isPending && setIsCreateOpen(false)}
        title="Create a New Team Workspace"
        size="sm"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <p className="text-xs text-gray-500 dark:text-slate-400">
            Create an isolated workspace for your team with its own employees, projects, finance ledger, and Slack-style channels. You will be the workspace Admin.
          </p>
          <Input
            label="Team Name"
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            placeholder="e.g. Acme Engineering"
            required
            disabled={createMutation.isPending}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsCreateOpen(false)}
              disabled={createMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={createMutation.isPending}>
              Create Team
            </Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
