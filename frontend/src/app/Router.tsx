import React, { Suspense, lazy } from 'react'
import { createBrowserRouter, isRouteErrorResponse, Navigate, useRouteError } from 'react-router-dom'
import { RootLayout } from '@/components/layout/RootLayout'
import { LandingPage } from '@/features/landing/pages/LandingPage'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { RegisterPage } from '@/features/auth/pages/RegisterPage'
import { useAuthStore } from '@/features/auth/store'
import { Spinner } from '@/components/ui/Spinner'

const TermsPage = lazy(() =>
  import('@/features/landing/pages/LandingInfoPages').then((m) => ({ default: m.TermsPage }))
)
const PrivacyPage = lazy(() =>
  import('@/features/landing/pages/LandingInfoPages').then((m) => ({ default: m.PrivacyPage }))
)
const OverviewPage = lazy(() =>
  import('@/features/landing/pages/LandingInfoPages').then((m) => ({ default: m.OverviewPage }))
)
const DashboardPage = lazy(() =>
  import('@/features/dashboard/pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
)
const EmployeesPage = lazy(() =>
  import('@/features/employees/pages/EmployeesPage').then((m) => ({ default: m.EmployeesPage }))
)
const ProjectsPage = lazy(() =>
  import('@/features/projects/pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage }))
)
const FinancePage = lazy(() =>
  import('@/features/finance/pages/FinancePage').then((m) => ({ default: m.FinancePage }))
)
const CalendarPage = lazy(() =>
  import('@/features/calendar/pages/CalendarPage').then((m) => ({ default: m.CalendarPage }))
)
const TeamChatPage = lazy(() =>
  import('@/features/workspace/pages/TeamChatPage').then((m) => ({ default: m.TeamChatPage }))
)
const AppDrawerPage = lazy(() =>
  import('@/features/apps/pages/AppDrawerPage').then((m) => ({ default: m.AppDrawerPage }))
)
const SettingsPage = lazy(() =>
  import('@/features/settings/pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
)
const ProfilePage = lazy(() =>
  import('@/features/profile/pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
)

const PageLoader: React.FC = () => (
  <div className="min-h-[50vh] w-full flex flex-col items-center justify-center gap-3 p-8">
    <Spinner size="lg" />
    <p className="text-xs font-medium text-gray-500 dark:text-slate-400">Loading view...</p>
  </div>
)

function withSuspense(node: React.ReactNode): React.ReactElement {
  return <Suspense fallback={<PageLoader />}>{node}</Suspense>
}

export const RouteErrorFallback: React.FC = () => {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
    ? error.message
    : 'An unexpected routing or loading error occurred.'

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-2xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 shadow-xl p-8 text-center space-y-4">
        <div className="inline-flex w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 items-center justify-center font-black text-lg">
          !
        </div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">
          Unable to Load Page
        </h1>
        <p className="text-sm text-gray-500 dark:text-slate-400 break-words">
          {message}
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            Reload
          </button>
          <a
            href="/"
            className="px-4 py-2 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
          >
            Return Home
          </a>
        </div>
      </div>
    </div>
  )
}

interface ProtectedRouteProps {
  children: React.ReactNode
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { token, isAuthenticated } = useAuthStore()

  if (!token || !token.trim() || !isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <LandingPage />,
    errorElement: <RouteErrorFallback />,
  },
  {
    path: '/terms',
    element: withSuspense(<TermsPage />),
    errorElement: <RouteErrorFallback />,
  },
  {
    path: '/privacy',
    element: withSuspense(<PrivacyPage />),
    errorElement: <RouteErrorFallback />,
  },
  {
    path: '/overview',
    element: withSuspense(<OverviewPage />),
    errorElement: <RouteErrorFallback />,
  },
  {
    path: '/login',
    element: <LoginPage />,
    errorElement: <RouteErrorFallback />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
    errorElement: <RouteErrorFallback />,
  },
  {
    element: (
      <ProtectedRoute>
        <RootLayout />
      </ProtectedRoute>
    ),
    errorElement: <RouteErrorFallback />,
    children: [
      {
        path: '/dashboard',
        element: withSuspense(<DashboardPage />),
      },
      {
        path: '/employees',
        element: withSuspense(<EmployeesPage />),
      },
      {
        path: '/projects',
        element: withSuspense(<ProjectsPage />),
      },
      {
        path: '/finance',
        element: withSuspense(<FinancePage />),
      },
      {
        path: '/calendar',
        element: withSuspense(<CalendarPage />),
      },
      {
        path: '/team',
        element: withSuspense(<TeamChatPage />),
      },
      {
        path: '/apps',
        element: withSuspense(<AppDrawerPage />),
      },
      {
        path: '/settings',
        element: withSuspense(<SettingsPage />),
      },
      {
        path: '/profile',
        element: withSuspense(<ProfilePage />),
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])
