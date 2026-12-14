import { create } from 'zustand'

function getInitialTheme(): boolean {
  try {
    const saved = localStorage.getItem('trm-theme')
    if (saved !== null) {
      return saved === 'dark'
    }
  } catch {
    // Ignore storage access errors
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  }
  return false
}

function applyTheme(isDark: boolean): void {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', isDark)
  }
  try {
    localStorage.setItem('trm-theme', isDark ? 'dark' : 'light')
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

interface DarkModeState {
  isDark: boolean
  setIsDark: (value: boolean | ((prev: boolean) => boolean)) => void
  toggleDarkMode: () => void
}

const initialDark = getInitialTheme()
applyTheme(initialDark)

export const useDarkModeStore = create<DarkModeState>((set) => ({
  isDark: initialDark,
  setIsDark: (value) =>
    set((state) => {
      const next = typeof value === 'function' ? value(state.isDark) : value
      applyTheme(next)
      return { isDark: next }
    }),
  toggleDarkMode: () =>
    set((state) => {
      const next = !state.isDark
      applyTheme(next)
      return { isDark: next }
    }),
}))

export function useDarkMode() {
  const isDark = useDarkModeStore((s) => s.isDark)
  const toggleDarkMode = useDarkModeStore((s) => s.toggleDarkMode)
  const setIsDark = useDarkModeStore((s) => s.setIsDark)
  return { isDark, toggleDarkMode, setIsDark }
}
