import React, { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { MobileMenu } from './MobileMenu'
import { Breadcrumbs, CommandPalette } from '@/components/ui'
import { wakeBackend } from '@/features/auth/api'
import { isBackendRecentlyAwake, useAuthStore } from '@/features/auth/store'
import { isDemoSessionToken } from '@/lib/axios'
import { useUIStore } from '@/stores/uiStore'

export const RootLayout: React.FC = () => {
  const queryClient = useQueryClient()
  const token = useAuthStore((s) => s.token)
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)
  const [isWakingBackend, setIsWakingBackend] = useState(false)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault()
        toggleSidebar()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleSidebar])

  useEffect(() => {
    if (!token || isDemoSessionToken(token) || isBackendRecentlyAwake()) return

    const controller = new AbortController()
    let active = true
    let neededWake = false
    const timer = window.setTimeout(() => {
      if (active) {
        neededWake = true
        setIsWakingBackend(true)
      }
    }, 3500)

    void wakeBackend(controller.signal).then((awake) => {
      window.clearTimeout(timer)
      if (!active) return
      setIsWakingBackend(false)
      if (awake && neededWake) {
        void queryClient.invalidateQueries()
      }
    })

    return () => {
      active = false
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [token, queryClient])

  return (
    <div className="flex h-screen bg-[#F8F9FD] dark:bg-slate-900 font-sans transition-colors duration-300 overflow-hidden">
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Mobile Navigation */}
      <MobileMenu />

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto no-scrollbar relative flex flex-col">
        <Header />
        <Breadcrumbs />

        {isWakingBackend && (
          <div className="mx-4 md:mx-8 mt-4 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-900/20 px-4 py-2.5 text-sm text-indigo-800 dark:text-indigo-200 flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-indigo-500 animate-pulse" />
            Waking up the backend server from sleep (cold start can take 60–120s on Render free tier). Data will appear automatically once ready...
          </div>
        )}

        <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8 w-full flex-1">
          <Outlet />
        </div>
      </main>

      {/* Global Command Palette (⌘K / Ctrl+K) */}
      <CommandPalette />
    </div>
  )
}
