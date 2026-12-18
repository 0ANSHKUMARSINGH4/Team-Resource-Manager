import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowRight } from 'lucide-react'
import { register as registerApi, wakeBackend } from '../api'
import { GoogleSignInButton } from '../components/GoogleSignInButton'
import { useGoogleAuth } from '../hooks/useGoogleAuth'
import { useAuthStore } from '../store'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name must be at least 2 characters'),
    email: z.string().email('Please enter a valid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  })

type RegisterFormValues = z.infer<typeof registerSchema>

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate()
  const { login } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)
  const [isWakingServer, setIsWakingServer] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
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
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  const onSubmit = async (data: RegisterFormValues) => {
    submitControllerRef.current?.abort()
    const controller = new AbortController()
    submitControllerRef.current = controller
    setIsLoading(true)
    setStatusMessage('Creating account — checking backend readiness...')

    try {
      const response = await registerApi(
        {
          fullName: data.fullName,
          email: data.email,
          password: data.password,
        },
        controller.signal,
        (msg) => {
          if (!controller.signal.aborted) setStatusMessage(msg)
        }
      )
      login(response.token, response.user)
      toast.success('Account created successfully! Welcome to TRM.')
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
        toast.error('Cloud server is waking up (cold start). Please wait ~20–30s and try signing up again.')
      } else if (status === 409) {
        toast.error('An account with this email already exists. Try signing in instead.')
      } else {
        const msg = error.response?.data?.message || 'Registration failed. Please try again.'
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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Create an Account</h1>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
            Get started with Team Resource Manager
          </p>
        </div>

        <Card className="p-8 shadow-xl">
          {(isWakingServer || isLoading) && (
            <div className="mb-4 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/40 px-3.5 py-2 text-xs text-indigo-800 dark:text-indigo-200 flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-indigo-500 animate-pulse shrink-0" />
              <span>
                {statusMessage ||
                  'Waking cloud server from sleep... Registration will respond faster once warm.'}
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Input
                label="Full Name"
                placeholder="Sarah Connor"
                error={errors.fullName?.message}
                {...register('fullName')}
              />
            </div>

            <div>
              <Input
                label="Email Address"
                type="email"
                placeholder="sarah@company.com"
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

            <div>
              <Input
                label="Confirm Password"
                type="password"
                placeholder="••••••••"
                error={errors.confirmPassword?.message}
                {...register('confirmPassword')}
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full py-2.5 mt-2"
              loading={isLoading}
            >
              Sign Up <ArrowRight size={16} />
            </Button>
          </form>

          <GoogleSignInButton onCredential={handleGoogleCredential} disabled={isLoading} />

          <div className="mt-6 pt-6 border-t border-gray-100 dark:border-slate-700 text-center">
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-medium text-primary hover:text-indigo-600 transition-colors"
              >
                Sign in
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  )
}
