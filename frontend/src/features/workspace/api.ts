import api from '@/lib/axios'
import type {
  Workspace,
  WorkspaceMembersResponse,
  ChatGroup,
  ChatMessage,
} from './types'

export async function listWorkspaces(): Promise<Workspace[]> {
  const res = await api.get<Workspace[]>('/workspaces')
  return res.data
}

export async function createWorkspace(name: string): Promise<Workspace> {
  const res = await api.post<Workspace>('/workspaces', { name })
  return res.data
}

export async function getWorkspaceMembers(workspaceId: number): Promise<WorkspaceMembersResponse> {
  const res = await api.get<WorkspaceMembersResponse>(`/workspaces/${workspaceId}/members`)
  return res.data
}

export async function addWorkspaceMember(
  workspaceId: number,
  payload: { email: string; role: 'ADMIN' | 'MEMBER' }
): Promise<WorkspaceMembersResponse> {
  const res = await api.post<WorkspaceMembersResponse>(`/workspaces/${workspaceId}/members`, payload)
  return res.data
}

export async function removeWorkspaceMember(workspaceId: number, userId: number): Promise<void> {
  await api.delete(`/workspaces/${workspaceId}/members/${userId}`)
}

export async function cancelWorkspaceInvite(workspaceId: number, inviteId: number): Promise<void> {
  await api.delete(`/workspaces/${workspaceId}/invites/${inviteId}`)
}

export async function listChatGroups(workspaceId: number): Promise<ChatGroup[]> {
  const res = await api.get<ChatGroup[]>(`/workspaces/${workspaceId}/groups`)
  return res.data
}

export async function createChatGroup(
  workspaceId: number,
  payload: { name: string; description?: string; isPrivate: boolean; memberUserIds?: number[] }
): Promise<ChatGroup> {
  const res = await api.post<ChatGroup>(`/workspaces/${workspaceId}/groups`, payload)
  return res.data
}

export async function addChatGroupMembers(
  workspaceId: number,
  groupId: number,
  userIds: number[]
): Promise<void> {
  await api.post(`/workspaces/${workspaceId}/groups/${groupId}/members`, { userIds })
}

export async function listGroupMessages(
  workspaceId: number,
  groupId: number,
  afterId?: number
): Promise<ChatMessage[]> {
  const res = await api.get<ChatMessage[]>(`/workspaces/${workspaceId}/groups/${groupId}/messages`, {
    params: afterId ? { afterId } : undefined,
  })
  return res.data
}

export async function sendGroupMessage(
  workspaceId: number,
  groupId: number,
  content: string
): Promise<ChatMessage> {
  const res = await api.post<ChatMessage>(`/workspaces/${workspaceId}/groups/${groupId}/messages`, {
    content,
  })
  return res.data
}
