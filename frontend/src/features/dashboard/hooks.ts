import { useQuery } from '@tanstack/react-query'
import { fetchDashboardStats } from './api'
import type { DashboardStats } from './types'
import { useAuthStore } from '@/features/auth/store'
import { isDemoSessionToken } from '@/lib/axios'

const DEMO_DASHBOARD_STATS: DashboardStats = {
  totalEmployees: 7,
  byDepartment: {
    Engineering: 2,
    Design: 1,
    Finance: 1,
    Product: 1,
    Operations: 1,
    Marketing: 1,
  },
  byStatus: {
    PERMANENT: 7,
  },
  byWorkMode: {
    REMOTE: 3,
    HYBRID: 2,
    ON_SITE: 2,
  },
  permanentRate: 100,
  averageDisciplineScore: 94.7,
}

export function useDashboardStats() {
  const token = useAuthStore((s) => s.token)
  const isDemo = isDemoSessionToken(token)

  return useQuery<DashboardStats>({
    queryKey: ['dashboard', 'stats'],
    queryFn: fetchDashboardStats,
    enabled: Boolean(token) && !isDemo,
    placeholderData: isDemo ? DEMO_DASHBOARD_STATS : undefined,
  })
}
