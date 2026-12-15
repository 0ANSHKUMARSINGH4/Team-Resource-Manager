import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} from './api'
import { getDemoEmployeesPage } from './demoData'
import type { EmployeeRequest, EmployeeFilters } from './types'
import { useAuthStore } from '@/features/auth/store'
import { isDemoSessionToken } from '@/lib/axios'

const EMPLOYEES_QUERY_KEY = ['employees']

export function useEmployees(filters?: EmployeeFilters) {
  const token = useAuthStore((s) => s.token)
  const isDemo = isDemoSessionToken(token)
  return useQuery({
    queryKey: [...EMPLOYEES_QUERY_KEY, filters],
    queryFn: () => getEmployees(filters),
    enabled: Boolean(token) && !isDemo,
    placeholderData: isDemo ? () => getDemoEmployeesPage(filters) : undefined,
  })
}

export function useCreateEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: EmployeeRequest) => createEmployee(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<EmployeeRequest> }) =>
      updateEmployee(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteEmployee(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}
