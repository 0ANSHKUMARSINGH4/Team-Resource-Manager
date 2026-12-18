import React from 'react'
import { Lock, RefreshCw, MessageSquare } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/features/auth/store'
import { queryClient } from '@/lib/queryClient'

export const NoWorkspaceBanner: React.FC = () => {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['workspaces'] })
    queryClient.invalidateQueries({ queryKey: ['employees'] })
    queryClient.invalidateQueries({ queryKey: ['projects'] })
    queryClient.invalidateQueries({ queryKey: ['finance'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  return (
    <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/90 dark:bg-amber-950/30 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
      <div className="flex items-start gap-3.5">
        <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 shrink-0">
          <Lock size={20} />
        </div>
        <div>
          <h3 className="text-sm font-bold text-amber-950 dark:text-amber-100">
            No Workspace Access Yet — Zero Data Mode
          </h3>
          <p className="text-xs text-amber-800/90 dark:text-amber-200/80 mt-1 max-w-2xl leading-relaxed">
            New accounts see zero CRM data until added by an administrator. Ask an admin to add{' '}
            <span className="font-semibold">{user?.email}</span> to their team so you can view
            workspace resources and join Slack groups.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Button type="button" variant="secondary" size="sm" onClick={handleRefresh}>
          <RefreshCw size={14} /> Check Access
        </Button>
        <Button type="button" variant="primary" size="sm" onClick={() => navigate('/team')}>
          <MessageSquare size={14} /> Team &amp; Chat
        </Button>
      </div>
    </div>
  )
}
