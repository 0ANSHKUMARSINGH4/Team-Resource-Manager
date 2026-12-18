import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import {
  Hash,
  Lock,
  Plus,
  Send,
  UserPlus,
  Users,
  Trash2,
  Shield,
  MessageSquare,
  Clock,
  X,
  RefreshCw,
  Radio,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  addChatGroupMembers,
  addWorkspaceMember,
  cancelWorkspaceInvite,
  createChatGroup,
  getWorkspaceMembers,
  listChatGroups,
  listGroupMessages,
  removeWorkspaceMember,
  sendGroupMessage,
} from '../api'
import { useActiveWorkspace, useTabVisible } from '../hooks'
import { useAuthStore } from '@/features/auth/store'
import { getApiErrorMessage } from '@/lib/axios'
import { queryClient } from '@/lib/queryClient'
import { Card } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'

function formatTime(iso?: string): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function getInitials(name?: string): string {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export const TeamChatPage: React.FC = () => {
  const token = useAuthStore((s) => s.token)
  const user = useAuthStore((s) => s.user)
  const isTabVisible = useTabVisible()
  const {
    workspaces,
    currentWorkspace,
    resolvedWorkspaceId,
    isAdmin: isWorkspaceAdmin,
    isDemo,
    isLoading: isWorkspacesLoading,
  } = useActiveWorkspace()

  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null)
  const [messageText, setMessageText] = useState('')
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false)
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false)
  const [isAddToGroupModalOpen, setIsAddToGroupModalOpen] = useState(false)

  // Create group form state
  const [groupName, setGroupName] = useState('')
  const [groupDesc, setGroupDesc] = useState('')
  const [groupPrivate, setGroupPrivate] = useState(false)
  const [selectedMemberIds, setSelectedMemberIds] = useState<number[]>([])

  // Add member form state
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'MEMBER' | 'ADMIN'>('MEMBER')

  // Add existing workspace members to an existing private group
  const [extraGroupMemberIds, setExtraGroupMemberIds] = useState<number[]>([])

  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { data: membersData } = useQuery({
    queryKey: ['workspace-members', resolvedWorkspaceId],
    queryFn: () => getWorkspaceMembers(resolvedWorkspaceId!),
    enabled: Boolean(resolvedWorkspaceId && !isDemo),
  })

  const { data: groups = [], isLoading: isGroupsLoading } = useQuery({
    queryKey: ['chat-groups', resolvedWorkspaceId],
    queryFn: () => listChatGroups(resolvedWorkspaceId!),
    enabled: Boolean(resolvedWorkspaceId && !isDemo),
    refetchInterval: isTabVisible && resolvedWorkspaceId ? 15_000 : false,
    refetchIntervalInBackground: false,
  })

  useEffect(() => {
    if (groups.length === 0) {
      setSelectedGroupId(null)
      return
    }
    const stillExists = selectedGroupId !== null && groups.some((g) => g.id === selectedGroupId)
    if (!stillExists) {
      setSelectedGroupId(groups[0].id)
    }
  }, [groups, selectedGroupId])

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) || null,
    [groups, selectedGroupId]
  )

  const { data: messages = [], isLoading: isMessagesLoading } = useQuery({
    queryKey: ['chat-messages', resolvedWorkspaceId, selectedGroupId],
    queryFn: () => listGroupMessages(resolvedWorkspaceId!, selectedGroupId!),
    enabled: Boolean(resolvedWorkspaceId && selectedGroupId && !isDemo),
    refetchInterval: isTabVisible && selectedGroupId ? 3500 : false,
    refetchIntervalInBackground: false,
  })

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, selectedGroupId])

  const sendMessageMutation = useMutation({
    mutationFn: (content: string) =>
      sendGroupMessage(resolvedWorkspaceId!, selectedGroupId!, content),
    onSuccess: () => {
      setMessageText('')
      queryClient.invalidateQueries({
        queryKey: ['chat-messages', resolvedWorkspaceId, selectedGroupId],
      })
      queryClient.invalidateQueries({
        queryKey: ['chat-groups', resolvedWorkspaceId],
      })
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to send message.', token))
    },
  })

  const createGroupMutation = useMutation({
    mutationFn: () =>
      createChatGroup(resolvedWorkspaceId!, {
        name: groupName.trim(),
        description: groupDesc.trim() || undefined,
        isPrivate: groupPrivate,
        memberUserIds: groupPrivate ? selectedMemberIds : undefined,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['chat-groups', resolvedWorkspaceId] })
      setSelectedGroupId(created.id)
      setIsGroupModalOpen(false)
      setGroupName('')
      setGroupDesc('')
      setGroupPrivate(false)
      setSelectedMemberIds([])
      toast.success(`Group #${created.name} created!`)
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to create group.', token))
    },
  })

  const addMemberMutation = useMutation({
    mutationFn: () =>
      addWorkspaceMember(resolvedWorkspaceId!, {
        email: inviteEmail.trim(),
        role: inviteRole,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-members', resolvedWorkspaceId] })
      queryClient.invalidateQueries({ queryKey: ['workspaces'] })
      setIsMemberModalOpen(false)
      setInviteEmail('')
      setInviteRole('MEMBER')
      toast.success('Team member added! If they have not signed up yet, they will join automatically when they log in.')
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to add member.', token))
    },
  })

  const removeMemberMutation = useMutation({
    mutationFn: (memberUserId: number) =>
      removeWorkspaceMember(resolvedWorkspaceId!, memberUserId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-members', resolvedWorkspaceId] })
      queryClient.invalidateQueries({ queryKey: ['workspaces'] })
      toast.success('Member removed from workspace.')
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to remove member.', token))
    },
  })

  const cancelInviteMutation = useMutation({
    mutationFn: (inviteId: number) => cancelWorkspaceInvite(resolvedWorkspaceId!, inviteId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-members', resolvedWorkspaceId] })
      toast.info('Pending invite cancelled.')
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to cancel invite.', token))
    },
  })

  const addToGroupMutation = useMutation({
    mutationFn: () =>
      addChatGroupMembers(resolvedWorkspaceId!, selectedGroupId!, extraGroupMemberIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat-groups', resolvedWorkspaceId] })
      setIsAddToGroupModalOpen(false)
      setExtraGroupMemberIds([])
      toast.success('Added members to private group.')
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to add members to group.', token))
    },
  })

  if (isDemo) {
    return (
      <Card className="p-8 text-center space-y-3 max-w-2xl mx-auto">
        <div className="inline-flex w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-primary items-center justify-center">
          <MessageSquare size={24} />
        </div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          Team & Slack Chat Unavailable in Offline Demo Mode
        </h2>
        <p className="text-sm text-gray-500 dark:text-slate-400">
          Sign in with your account (or Continue with Google) to manage your team members, create Slack-style groups, and chat in real time.
        </p>
      </Card>
    )
  }

  if (isWorkspacesLoading) {
    return (
      <div className="py-24 flex justify-center">
        <Spinner size="lg" />
      </div>
    )
  }

  if (workspaces.length === 0) {
    return (
      <Card className="p-8 md:p-10 text-center space-y-4 max-w-2xl mx-auto mt-6">
        <div className="inline-flex w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 items-center justify-center">
          <Lock size={26} />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          No Team or Conversations Yet
        </h2>
        <p className="text-sm text-gray-500 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
          Your account (<span className="font-semibold">{user?.email}</span>) currently sees zero
          data until an administrator adds your email to their team and groups.
        </p>
        <div className="pt-1">
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              queryClient.invalidateQueries({ queryKey: ['workspaces'] })
              toast.info('Checked for team invites')
            }}
          >
            <RefreshCw size={15} /> Check for Team Invite
          </Button>
        </div>
      </Card>
    )
  }

  const isAdmin = isWorkspaceAdmin || membersData?.myRole === 'ADMIN'
  const members = membersData?.members ?? []
  const invites = membersData?.invites ?? []

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = messageText.trim()
    if (!trimmed || !selectedGroupId || sendMessageMutation.isPending) return
    sendMessageMutation.mutate(trimmed)
  }

  const toggleUserSelection = (
    userId: number,
    list: number[],
    setter: React.Dispatch<React.SetStateAction<number[]>>
  ) => {
    setter(list.includes(userId) ? list.filter((id) => id !== userId) : [...list, userId])
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-8.5rem)] min-h-[540px]">
      {/* Left Sidebar: Channels & Team Members */}
      <Card className="lg:col-span-4 xl:col-span-3 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-slate-700 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-bold text-sm text-gray-900 dark:text-white truncate">
              {currentWorkspace?.name || 'Workspace'}
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-slate-400 flex items-center gap-1">
              <Shield size={11} className={isAdmin ? 'text-primary' : 'text-gray-400'} />
              {isAdmin ? 'Workspace Admin' : 'Team Member'}
            </p>
          </div>
          {isAdmin && (
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={() => setIsMemberModalOpen(true)}
              className="shrink-0"
            >
              <UserPlus size={14} /> Add Team
            </Button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-5">
          {/* Channels / Groups */}
          <div>
            <div className="flex items-center justify-between px-2 mb-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400 dark:text-slate-400">
                Groups & Channels
              </span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setIsGroupModalOpen(true)}
                  className="p-1 rounded-md text-gray-500 hover:text-primary hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  title="Create new group"
                >
                  <Plus size={15} />
                </button>
              )}
            </div>

            {isGroupsLoading ? (
              <p className="text-xs text-gray-400 px-2 py-2">Loading groups...</p>
            ) : groups.length === 0 ? (
              <p className="text-xs text-gray-400 px-2 py-2">No groups yet.</p>
            ) : (
              <div className="space-y-1">
                {groups.map((group) => {
                  const isSelected = group.id === selectedGroupId
                  return (
                    <button
                      key={group.id}
                      type="button"
                      onClick={() => setSelectedGroupId(group.id)}
                      className={`w-full text-left px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50 dark:bg-slate-700 text-primary dark:text-indigo-300 font-bold'
                          : 'text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {group.isPrivate ? (
                          <Lock size={14} className="shrink-0 opacity-75" />
                        ) : (
                          <Hash size={14} className="shrink-0 opacity-75" />
                        )}
                        <span className="text-xs truncate">{group.name}</span>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 shrink-0">
                        {group.memberCount}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Team Members */}
          <div>
            <div className="flex items-center justify-between px-2 mb-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400 dark:text-slate-400 flex items-center gap-1.5">
                <Users size={12} /> Team ({members.length})
              </span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setIsMemberModalOpen(true)}
                  className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                >
                  + Invite
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              {members.map((m) => (
                <div
                  key={m.userId}
                  className="px-2.5 py-2 rounded-xl bg-gray-50/70 dark:bg-slate-800/60 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-slate-700 text-primary dark:text-indigo-300 text-[11px] font-bold flex items-center justify-center shrink-0">
                      {getInitials(m.fullName)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-gray-800 dark:text-white truncate">
                        {m.fullName}
                        {m.email === user?.email ? ' (You)' : ''}
                      </p>
                      <p className="text-[10px] text-gray-500 dark:text-slate-400 truncate">
                        {m.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        m.role === 'ADMIN'
                          ? 'bg-indigo-100 dark:bg-indigo-950/70 text-primary dark:text-indigo-300'
                          : 'bg-gray-200/70 dark:bg-slate-700 text-gray-600 dark:text-slate-300'
                      }`}
                    >
                      {m.isOwner ? 'OWNER' : m.role}
                    </span>
                    {isAdmin && !m.isOwner && (
                      <button
                        type="button"
                        onClick={() => removeMemberMutation.mutate(m.userId)}
                        title="Remove member"
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {invites.map((inv) => (
                <div
                  key={inv.id}
                  className="px-2.5 py-2 rounded-xl border border-dashed border-amber-300 dark:border-amber-800/60 bg-amber-50/40 dark:bg-amber-950/20 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Clock size={13} className="text-amber-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-gray-800 dark:text-slate-200 truncate">
                        {inv.email}
                      </p>
                      <p className="text-[10px] text-amber-700 dark:text-amber-300">
                        Pending invite ({inv.role})
                      </p>
                    </div>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => cancelInviteMutation.mutate(inv.id)}
                      title="Cancel invite"
                      className="p-1 text-gray-400 hover:text-red-500 cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Right Pane: Slack-Style Chat Thread */}
      <Card className="lg:col-span-8 xl:col-span-9 flex flex-col overflow-hidden">
        {selectedGroup ? (
          <>
            <div className="px-5 py-3.5 border-b border-gray-100 dark:border-slate-700 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {selectedGroup.isPrivate ? (
                    <Lock size={16} className="text-primary shrink-0" />
                  ) : (
                    <Hash size={16} className="text-primary shrink-0" />
                  )}
                  <h2 className="font-bold text-base text-gray-900 dark:text-white truncate">
                    {selectedGroup.name}
                  </h2>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-300">
                    {selectedGroup.memberCount} {selectedGroup.memberCount === 1 ? 'member' : 'members'}
                  </span>
                </div>
                {selectedGroup.description && (
                  <p className="text-xs text-gray-500 dark:text-slate-400 truncate mt-0.5">
                    {selectedGroup.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                    isTabVisible
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-gray-100 dark:bg-slate-700 text-gray-500'
                  }`}
                  title="Polls while tab is visible and pauses when idle"
                >
                  <Radio size={12} className={isTabVisible ? 'animate-pulse' : ''} />
                  {isTabVisible ? 'Live Sync' : 'Paused'}
                </span>
                {isAdmin && selectedGroup.isPrivate && members.length > 1 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setIsAddToGroupModalOpen(true)}
                  >
                    <UserPlus size={14} /> Add to Group
                  </Button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-gray-50/40 dark:bg-slate-900/30">
              {isMessagesLoading ? (
                <p className="text-xs text-gray-400 text-center py-8">Loading messages...</p>
              ) : messages.length === 0 ? (
                <div className="text-center py-12 space-y-2">
                  <div className="inline-flex w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-slate-800 text-primary items-center justify-center">
                    {selectedGroup.isPrivate ? <Lock size={20} /> : <Hash size={20} />}
                  </div>
                  <h4 className="font-bold text-sm text-gray-800 dark:text-white">
                    Welcome to #{selectedGroup.name}
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-slate-400 max-w-sm mx-auto">
                    This is the start of the conversation. Send a message below to kick things off with your team!
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.senderEmail === user?.email
                  return (
                    <div
                      key={msg.id}
                      className={`flex items-start gap-3 ${isMe ? 'flex-row-reverse' : ''}`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-indigo-700 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm">
                        {getInitials(msg.senderName)}
                      </div>
                      <div className={`max-w-[75%] space-y-1 ${isMe ? 'items-end text-right' : ''}`}>
                        <div className={`flex items-baseline gap-2 ${isMe ? 'justify-end' : ''}`}>
                          <span className="text-xs font-bold text-gray-800 dark:text-slate-200">
                            {msg.senderName}
                          </span>
                          <span className="text-[10px] text-gray-400 dark:text-slate-500">
                            {formatTime(msg.createdAt)}
                          </span>
                        </div>
                        <div
                          className={`inline-block px-3.5 py-2 rounded-2xl text-sm whitespace-pre-wrap break-words text-left shadow-sm ${
                            isMe
                              ? 'bg-primary text-white rounded-tr-sm'
                              : 'bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 border border-gray-100 dark:border-slate-700 rounded-tl-sm'
                          }`}
                        >
                          {msg.content}
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={handleSend}
              className="p-3.5 border-t border-gray-100 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-end gap-2.5"
            >
              <textarea
                rows={1}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSend(e)
                  }
                }}
                placeholder={`Message #${selectedGroup.name}...`}
                className="flex-1 resize-none rounded-xl border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-900/60 px-3.5 py-2.5 text-sm text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <Button
                type="submit"
                variant="primary"
                loading={sendMessageMutation.isPending}
                disabled={!messageText.trim()}
                className="px-4 py-2.5"
              >
                <Send size={15} /> Send
              </Button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <MessageSquare size={32} className="text-gray-300 dark:text-slate-600" />
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Select a group or create a new channel to start talking.
            </p>
          </div>
        )}
      </Card>

      {/* Create Group Modal */}
      <Modal
        isOpen={isGroupModalOpen}
        onClose={() => !createGroupMutation.isPending && setIsGroupModalOpen(false)}
        title="Create a Group / Channel"
        size="md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (groupName.trim().length < 2) {
              toast.error('Group name must be at least 2 characters.')
              return
            }
            createGroupMutation.mutate()
          }}
          className="space-y-4"
        >
          <Input
            label="Channel / Group Name"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="e.g. engineering-standup"
            required
            disabled={createGroupMutation.isPending}
          />
          <Input
            label="Description (optional)"
            value={groupDesc}
            onChange={(e) => setGroupDesc(e.target.value)}
            placeholder="What is this group for?"
            disabled={createGroupMutation.isPending}
          />
          <label className="flex items-start gap-2.5 p-3 rounded-xl border border-gray-200 dark:border-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={groupPrivate}
              onChange={(e) => setGroupPrivate(e.target.checked)}
              className="mt-0.5 h-4 w-4 text-primary rounded"
            />
            <div>
              <span className="text-xs font-bold text-gray-800 dark:text-white block">
                Make Private Group
              </span>
              <span className="text-[11px] text-gray-500 dark:text-slate-400">
                Only invited workspace members can see and message in a private group.
              </span>
            </div>
          </label>

          {groupPrivate && members.length > 0 && (
            <div className="space-y-1.5 max-h-40 overflow-y-auto border border-gray-100 dark:border-slate-700 rounded-xl p-2.5">
              <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 px-1">
                Include Members:
              </p>
              {members
                .filter((m) => m.email !== user?.email)
                .map((m) => (
                  <label
                    key={m.userId}
                    className="flex items-center gap-2 px-2 py-1 rounded hover:bg-gray-50 dark:hover:bg-slate-700/40 cursor-pointer text-xs text-gray-800 dark:text-slate-200"
                  >
                    <input
                      type="checkbox"
                      checked={selectedMemberIds.includes(m.userId)}
                      onChange={() =>
                        toggleUserSelection(m.userId, selectedMemberIds, setSelectedMemberIds)
                      }
                    />
                    <span>{m.fullName}</span>
                    <span className="text-gray-400">({m.email})</span>
                  </label>
                ))}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsGroupModalOpen(false)}
              disabled={createGroupMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={createGroupMutation.isPending}>
              Create Group
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Team Member Modal (Admin only) */}
      <Modal
        isOpen={isMemberModalOpen}
        onClose={() => !addMemberMutation.isPending && setIsMemberModalOpen(false)}
        title="Add Team Member"
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!inviteEmail.trim()) return
            addMemberMutation.mutate()
          }}
          className="space-y-4"
        >
          <p className="text-xs text-gray-500 dark:text-slate-400">
            Enter their personal Google or email address. They will get access to this workspace&apos;s employees, projects, finance, and channels.
          </p>
          <Input
            label="Email Address"
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="teammate@gmail.com"
            required
            disabled={addMemberMutation.isPending}
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">
              Role
            </label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as 'MEMBER' | 'ADMIN')}
              className="w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-gray-800 dark:text-white"
            >
              <option value="MEMBER">Member (can view/edit CRM & create groups)</option>
              <option value="ADMIN">Admin (can also add/remove team members)</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsMemberModalOpen(false)}
              disabled={addMemberMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={addMemberMutation.isPending}>
              Add to Team
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Existing Workspace Members to Private Group */}
      <Modal
        isOpen={isAddToGroupModalOpen}
        onClose={() => !addToGroupMutation.isPending && setIsAddToGroupModalOpen(false)}
        title={`Add Members to #${selectedGroup?.name || ''}`}
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            addToGroupMutation.mutate()
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {members.map((m) => (
              <label
                key={m.userId}
                className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-gray-50 dark:hover:bg-slate-700/40 cursor-pointer text-xs text-gray-800 dark:text-slate-200"
              >
                <input
                  type="checkbox"
                  checked={extraGroupMemberIds.includes(m.userId)}
                  onChange={() =>
                    toggleUserSelection(m.userId, extraGroupMemberIds, setExtraGroupMemberIds)
                  }
                />
                <span>{m.fullName}</span>
                <span className="text-gray-400">({m.email})</span>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsAddToGroupModalOpen(false)}
              disabled={addToGroupMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={addToGroupMutation.isPending}
              disabled={extraGroupMemberIds.length === 0}
            >
              Add Selected
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
