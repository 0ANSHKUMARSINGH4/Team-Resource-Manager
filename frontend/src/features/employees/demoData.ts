import type { PagedResponse } from '@/types'
import type { Employee, EmployeeFilters } from './types'

export const DEMO_EMPLOYEES: Employee[] = [
  {
    id: 1,
    name: 'Sarah Connor',
    email: 'sarah.connor@trm.com',
    department: 'Engineering',
    designation: 'Staff Systems Architect',
    age: 34,
    phone: '+1 (415) 555-0142',
    status: 'PERMANENT',
    workMode: 'REMOTE',
    disciplineScore: 98,
    joinDate: '2023-03-15',
    salary: 145000,
  },
  {
    id: 2,
    name: 'Marcus Vance',
    email: 'marcus.vance@trm.com',
    department: 'Design',
    designation: 'Principal Product Designer',
    age: 31,
    phone: '+1 (415) 555-0198',
    status: 'PERMANENT',
    workMode: 'HYBRID',
    disciplineScore: 95,
    joinDate: '2023-06-01',
    salary: 132000,
  },
  {
    id: 3,
    name: 'Elena Rostova',
    email: 'elena.rostova@trm.com',
    department: 'Engineering',
    designation: 'Senior SRE Lead',
    age: 29,
    phone: '+1 (415) 555-0174',
    status: 'PERMANENT',
    workMode: 'REMOTE',
    disciplineScore: 94,
    joinDate: '2024-01-10',
    salary: 128000,
  },
  {
    id: 4,
    name: 'David Chen',
    email: 'david.chen@trm.com',
    department: 'Finance',
    designation: 'Financial Controller',
    age: 37,
    phone: '+1 (415) 555-0131',
    status: 'PERMANENT',
    workMode: 'ON_SITE',
    disciplineScore: 97,
    joinDate: '2022-11-20',
    salary: 138000,
  },
  {
    id: 5,
    name: 'Priya Nair',
    email: 'priya.nair@trm.com',
    department: 'Product',
    designation: 'Lead Product Manager',
    age: 30,
    phone: '+1 (415) 555-0165',
    status: 'PERMANENT',
    workMode: 'HYBRID',
    disciplineScore: 96,
    joinDate: '2023-08-14',
    salary: 135000,
  },
  {
    id: 6,
    name: 'Liam O’Connor',
    email: 'liam.oconnor@trm.com',
    department: 'Operations',
    designation: 'Delivery Operations Lead',
    age: 33,
    phone: '+1 (415) 555-0119',
    status: 'PERMANENT',
    workMode: 'ON_SITE',
    disciplineScore: 92,
    joinDate: '2024-02-05',
    salary: 118000,
  },
  {
    id: 7,
    name: 'Aisha Patel',
    email: 'aisha.patel@trm.com',
    department: 'Marketing',
    designation: 'Growth Analytics Manager',
    age: 28,
    phone: '+1 (415) 555-0183',
    status: 'PERMANENT',
    workMode: 'REMOTE',
    disciplineScore: 91,
    joinDate: '2024-05-01',
    salary: 112000,
  },
]

export function getDemoEmployeesPage(filters?: EmployeeFilters): PagedResponse<Employee> {
  const search = (filters?.search ?? '').trim().toLowerCase()
  const department = (filters?.department ?? '').trim().toLowerCase()
  const status = (filters?.status ?? '').trim().toLowerCase()

  const filtered = DEMO_EMPLOYEES.filter((emp) => {
    const matchesSearch =
      !search ||
      emp.name.toLowerCase().includes(search) ||
      (emp.email ?? '').toLowerCase().includes(search) ||
      (emp.designation ?? '').toLowerCase().includes(search)
    const matchesDept = !department || emp.department.toLowerCase() === department
    const matchesStatus = !status || String(emp.status).toLowerCase() === status
    return matchesSearch && matchesDept && matchesStatus
  })

  const page = Math.max(0, filters?.page ?? 0)
  const size = Math.max(1, filters?.size ?? 10)
  const start = page * size
  const content = filtered.slice(start, start + size)
  const totalPages = Math.max(1, Math.ceil(filtered.length / size))

  return {
    content,
    page,
    size,
    totalElements: filtered.length,
    totalPages,
    last: page + 1 >= totalPages,
  }
}
