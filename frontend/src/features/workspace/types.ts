export interface Workspace {
  id: number
  name: string
  ownerId: number
  myRole: 'ADMIN' | 'MEMBER' | string
  memberCount: number
  isOwner: boolean
  createdAt?: string
}

export interface WorkspaceMemberItem {
  userId: number
  email: string
  fullName: string
  role: 'ADMIN' | 'MEMBER' | string
  isOwner: boolean
  joinedAt?: string
}

export interface WorkspaceInviteItem {
  id: number
  email: string
  role: 'ADMIN' | 'MEMBER' | string
  createdAt?: string
}

export interface WorkspaceMembersResponse {
  myRole: 'ADMIN' | 'MEMBER' | string
  members: WorkspaceMemberItem[]
  invites: WorkspaceInviteItem[]
}

export interface ChatGroup {
  id: number
  workspaceId: number
  name: string
  description?: string
  isPrivate: boolean
  memberCount: number
  lastMessagePreview?: string
  lastMessageSender?: string
  lastMessageAt?: string
}

export interface ChatMessage {
  id: number
  groupId: number
  senderId: number
  senderName: string
  senderEmail: string
  content: string
  createdAt?: string
}
