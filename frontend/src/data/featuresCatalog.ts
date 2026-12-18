import {
  LayoutDashboard,
  Wallet,
  Users,
  Briefcase,
  Calendar as CalendarIcon,
  UserCheck,
  Activity,
  Clock,
  FileText,
  BarChart3,
  MessageSquare,
  type LucideIcon,
} from 'lucide-react'

export interface AppFeature {
  id: string
  name: string
  to: string
  icon: LucideIcon
  category: 'Core CRM' | 'Operations' | 'Finance' | 'Productivity'
  description: string
  gradient: string
  badge?: string
  isDefaultPinned: boolean
}

export const ALL_FEATURES: AppFeature[] = [
  {
    id: 'dashboard',
    name: 'Dashboard',
    to: '/dashboard',
    icon: LayoutDashboard,
    category: 'Core CRM',
    description: '360° Executive Resource & KPI analytics overview',
    gradient: 'from-blue-500 to-indigo-600',
    badge: 'Core',
    isDefaultPinned: true,
  },
  {
    id: 'employees',
    name: 'Talent Directory',
    to: '/employees',
    icon: Users,
    category: 'Core CRM',
    description: 'Talent capacity, department filters & discipline scores',
    gradient: 'from-violet-500 to-purple-600',
    badge: 'Core',
    isDefaultPinned: true,
  },
  {
    id: 'projects',
    name: 'Projects & Sprints',
    to: '/projects',
    icon: Briefcase,
    category: 'Operations',
    description: 'Agile Kanban delivery board, sprint velocity & tasks',
    gradient: 'from-indigo-500 to-blue-600',
    badge: 'Kanban',
    isDefaultPinned: true,
  },
  {
    id: 'finance',
    name: 'Finance & Ledger',
    to: '/finance',
    icon: Wallet,
    category: 'Finance',
    description: 'Double-entry transaction ledger, gross burn & margins',
    gradient: 'from-emerald-500 to-teal-600',
    badge: 'Ledger',
    isDefaultPinned: true,
  },
  {
    id: 'calendar',
    name: 'Milestone Calendar',
    to: '/calendar',
    icon: CalendarIcon,
    category: 'Operations',
    description: 'Sprint delivery dates, team milestones & holidays',
    gradient: 'from-amber-500 to-orange-600',
    badge: 'Roadmap',
    isDefaultPinned: true,
  },
  {
    id: 'team',
    name: 'Team & Chat',
    to: '/team',
    icon: MessageSquare,
    category: 'Operations',
    description: 'Manage team members, create groups, and Slack-style channels',
    gradient: 'from-sky-500 to-indigo-600',
    badge: 'Slack',
    isDefaultPinned: true,
  },
  {
    id: 'clients',
    name: 'Client Accounts',
    to: '/projects',
    icon: UserCheck,
    category: 'Core CRM',
    description: 'Enterprise accounts, client retainers & contracts',
    gradient: 'from-cyan-500 to-blue-500',
    badge: 'CRM 2.0',
    isDefaultPinned: false,
  },
  {
    id: 'activity',
    name: 'Activity Stream',
    to: '/dashboard',
    icon: Activity,
    category: 'Operations',
    description: 'Live audit log, team changes & real-time event feed',
    gradient: 'from-rose-500 to-pink-600',
    badge: 'Audit',
    isDefaultPinned: false,
  },
  {
    id: 'timetracking',
    name: 'Time & Bandwidth',
    to: '/employees',
    icon: Clock,
    category: 'Productivity',
    description: 'Workload capacity heatmaps, timesheets & allocation',
    gradient: 'from-amber-600 to-yellow-500',
    badge: 'New',
    isDefaultPinned: false,
  },
  {
    id: 'documents',
    name: 'Document Vault',
    to: '/settings',
    icon: FileText,
    category: 'Productivity',
    description: 'Team contracts, NDA repository & employee paperwork',
    gradient: 'from-slate-600 to-gray-800',
    badge: 'Vault',
    isDefaultPinned: false,
  },
  {
    id: 'reports',
    name: 'Analytics & Reports',
    to: '/finance',
    icon: BarChart3,
    category: 'Finance',
    description: 'Custom CSV export wizard, runway formulas & metrics',
    gradient: 'from-fuchsia-500 to-purple-600',
    badge: 'BI Tool',
    isDefaultPinned: false,
  },
]

export const FEATURES_BY_ID = new Map<string, AppFeature>(
  ALL_FEATURES.map((feature) => [feature.id, feature])
)

export const FEATURE_CATEGORIES = [
  'All',
  'Core CRM',
  'Operations',
  'Finance',
  'Productivity',
] as const
