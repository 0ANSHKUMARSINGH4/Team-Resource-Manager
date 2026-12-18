import React, { useEffect, useRef, useState } from 'react'

interface GoogleCredentialResponse {
  credential?: string
}

interface GoogleIdApi {
  initialize: (config: {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
  }) => void
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black'
      size?: 'large' | 'medium' | 'small'
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
      shape?: 'rectangular' | 'pill' | 'circle' | 'square'
      width?: number
      logo_alignment?: 'left' | 'center'
    }
  ) => void
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleIdApi
      }
    }
  }
}

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
let gsiScriptPromise: Promise<void> | null = null

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'))
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve()
  }
  if (gsiScriptPromise) {
    return gsiScriptPromise
  }

  gsiScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SCRIPT_SRC}"]`)
    if (existing) {
      if (window.google?.accounts?.id) {
        resolve()
        return
      }
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script')), {
        once: true,
      })
      return
    }

    const script = document.createElement('script')
    script.src = GSI_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      gsiScriptPromise = null
      reject(new Error('Failed to load Google Sign-In script'))
    }
    document.head.appendChild(script)
  })

  return gsiScriptPromise
}

interface GoogleSignInButtonProps {
  onCredential: (credential: string) => void
  disabled?: boolean
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onCredential,
  disabled = false,
}) => {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim()
  const containerRef = useRef<HTMLDivElement | null>(null)
  const onCredentialRef = useRef(onCredential)
  const [scriptFailed, setScriptFailed] = useState(false)

  useEffect(() => {
    onCredentialRef.current = onCredential
  }, [onCredential])

  useEffect(() => {
    if (!clientId) return
    let active = true

    loadGoogleIdentityScript()
      .then(() => {
        if (!active || !containerRef.current) return
        const idApi = window.google?.accounts?.id
        if (!idApi) {
          setScriptFailed(true)
          return
        }

        const isDark = document.documentElement.classList.contains('dark')
        const width = Math.min(Math.max(containerRef.current.clientWidth || 340, 240), 400)

        idApi.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response.credential) {
              onCredentialRef.current(response.credential)
            }
          },
        })

        containerRef.current.innerHTML = ''
        idApi.renderButton(containerRef.current, {
          theme: isDark ? 'filled_black' : 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width,
          logo_alignment: 'left',
        })
      })
      .catch(() => {
        if (active) setScriptFailed(true)
      })

    return () => {
      active = false
    }
  }, [clientId])

  if (!clientId || scriptFailed) {
    return null
  }

  return (
    <div className="mt-4">
      <div className="relative flex items-center justify-center my-4">
        <div className="border-t border-gray-200 dark:border-slate-700 w-full" />
        <span className="px-3 text-xs uppercase tracking-wider text-gray-400 dark:text-slate-500 bg-white dark:bg-slate-800 shrink-0">
          or
        </span>
        <div className="border-t border-gray-200 dark:border-slate-700 w-full" />
      </div>
      <div
        ref={containerRef}
        className={`flex justify-center min-h-[42px] transition-opacity ${
          disabled ? 'opacity-60 pointer-events-none' : ''
        }`}
      />
    </div>
  )
}
