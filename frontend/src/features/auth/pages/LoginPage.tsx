import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowRight } from 'lucide-react'
import { login as loginApi, wakeBackend } from '../api'
import { GoogleSignInButton } from '../components/GoogleSignInButton'
import { useGoogleAuth } from '../hooks/useGoogleAuth'
import { useAuthStore } from '../store'
import { DEMO_TOKEN_PREFIX } from '@/lib/axios'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

type LoginFormValues = z.infer<typeof loginSchema>

export const LoginPage: React.FC = () => {
  const navigate = useNavigate()
  const { login } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)
  const [isWakingServer, setIsWakingServer] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string>('')
  const submitControllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    const wakeHintTimer = window.setTimeout(() => {
      if (active) setIsWakingServer(true)
    }, 2000)

    void wakeBackend(controller.signal, (msg) => {
      if (active) setStatusMessage(msg)
    }).finally(() => {
      window.clearTimeout(wakeHintTimer)
      if (active) setIsWakingServer(false)
    })

    return () => {
      active = false
      window.clearTimeout(wakeHintTimer)
      controller.abort()
      submitControllerRef.current?.abort()
    }
  }, [])

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const enterDemoSession = () => {
    login(`${DEMO_TOKEN_PREFIX}${Date.now()}`, {
      id: 1,
      email: 'admin@trm.com',
      fullName: 'Admin Manager',
      role: 'MANAGER',
    })
    toast.success('Signed in as Admin Manager (Offline Demo Mode)')
    navigate('/dashboard')
  }

  const onSubmit = async (data: LoginFormValues) => {
    submitControllerRef.current?.abort()
    const controller = new AbortController()
    submitControllerRef.current = controller
    setIsLoading(true)
    setStatusMessage('Signing in — checking backend readiness...')

    try {
      const response = await loginApi(data, controller.signal, (msg) => {
        if (!controller.signal.aborted) setStatusMessage(msg)
      })
      login(response.token, response.user)
      toast.success(`Welcome back, ${response.user.fullName}!`)
      navigate('/dashboard')
    } catch (err: unknown) {
      const error = err as { code?: string; name?: string; response?: { data?: { message?: string }; status?: number } }
      if (error.code === 'ERR_CANCELED' || error.name === 'CanceledError' || controller.signal.aborted) {
        return
      }
      const status = error.response?.status
      const isServerUnavailable =
        !status || status === 502 || status === 503 || status === 504 || error.code === 'ECONNABORTED'

      if (isServerUnavailable) {
        toast.error('Cloud backend is still waking up or unreachable. Please retry Sign In in a moment.')
      } else if (status === 401) {
        toast.error('Invalid email or password.')
      } else {
        const msg = error.response?.data?.message || 'Failed to login. Please check your credentials.'
        toast.error(msg)
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false)
      }
    }
  }

  const handleGoogleCredential = useGoogleAuth({
    submitControllerRef,
    setIsLoading,
    setStatusMessage,
  })

  const fillDemoCredentials = () => {
    setValue('email', 'admin@trm.com')
    setValue('password', 'admin123')
  }

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-slate-900 flex items-center justify-center p-4 transition-colors">
      <div className="w-full max-w-md">
        {/* Back to Homepage */}
        <div className="mb-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-primary dark:text-slate-400 dark:hover:text-indigo-400 transition-colors"
          >
            ← Back to Homepage
          </Link>
        </div>

        {/* Brand header */}
        <div className="text-center mb-8">
          <div className="inline-flex w-12 h-12 bg-gradient-to-br from-primary to-indigo-700 rounded-xl items-center justify-center text-white font-bold shadow-lg shadow-indigo-500/20 text-sm mb-3">
            TRM
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Team Resource Manager
          </h1>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
            Sign in to manage your team resources
          </p>
        </div>

        <Card className="p-8 shadow-xl">
          {(isWakingServer || isLoading) && (
            <div className="mb-4 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/40 px-3.5 py-2 text-xs text-indigo-800 dark:text-indigo-200 flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-indigo-500 animate-pulse shrink-0" />
              <span>
                {statusMessage ||
                  (isLoading
                    ? 'Signing in — waiting for backend response...'
                    : 'Waking cloud server in the background so Sign In completes faster...')}
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <Input
                label="Email Address"
                type="email"
                placeholder="you@company.com"
                error={errors.email?.message}
                {...register('email')}
              />
            </div>

            <div>
              <Input
                label="Password"
                type="password"
                placeholder="••••••••"
                error={errors.password?.message}
                {...register('password')}
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full py-2.5 mt-2"
              loading={isLoading}
            >
              Sign In <ArrowRight size={16} />
            </Button>
          </form>

          <GoogleSignInButton onCredential={handleGoogleCredential} disabled={isLoading} />

          <div className="mt-6 pt-6 border-t border-gray-100 dark:border-slate-700 text-center space-y-3">
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="font-medium text-primary hover:text-indigo-600 transition-colors"
              >
                Create one now
              </Link>
            </p>

            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="text-xs text-indigo-500 hover:text-indigo-600 underline cursor-pointer"
              >
                Fill demo credentials
              </button>
              <span className="text-gray-300 dark:text-slate-600">•</span>
              <button
                type="button"
                onClick={enterDemoSession}
                className="text-xs text-gray-500 hover:text-indigo-600 dark:text-slate-400 underline cursor-pointer"
              >
                Enter Demo Mode
              </button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
