import { useQuery } from '@tanstack/react-query'
import { fetchDashboardStats } from './api'
import type { DashboardStats } from './types'
import { useAuthStore } from '@/features/auth/store'
import { isDemoSessionToken } from '@/lib/axios'

export function useDashboardStats() {
  const token = useAuthStore((s) => s.token)
  return useQuery<DashboardStats>({
    queryKey: ['dashboard', 'stats'],
    queryFn: fetchDashboardStats,
    enabled: Boolean(token) && !isDemoSessionToken(token),
    placeholderData: {
      totalEmployees: 0,
      byDepartment: {},
      byStatus: {},
      byWorkMode: {},
      permanentRate: 0,
      averageDisciplineScore: 0,
    },
  })
}
