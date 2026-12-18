import { useCallback, type MutableRefObject } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { loginWithGoogle } from '../api'
import { useAuthStore } from '../store'

interface UseGoogleAuthOptions {
  submitControllerRef: MutableRefObject<AbortController | null>
  setIsLoading: (loading: boolean) => void
  setStatusMessage: (msg: string) => void
}

export function useGoogleAuth({
  submitControllerRef,
  setIsLoading,
  setStatusMessage,
}: UseGoogleAuthOptions) {
  const navigate = useNavigate()
  const login = useAuthStore((state) => state.login)

  return useCallback(
    async (credential: string) => {
      submitControllerRef.current?.abort()
      const controller = new AbortController()
      submitControllerRef.current = controller
      setIsLoading(true)
      setStatusMessage('Signing in with Google...')

      try {
        const response = await loginWithGoogle({ credential }, controller.signal, (msg) => {
          if (!controller.signal.aborted) setStatusMessage(msg)
        })
        login(response.token, response.user)
        toast.success(`Welcome, ${response.user.fullName}!`)
        navigate('/dashboard')
      } catch (err: unknown) {
        const error = err as {
          code?: string
          name?: string
          response?: { data?: { message?: string }; status?: number }
        }
        if (error.code === 'ERR_CANCELED' || error.name === 'CanceledError' || controller.signal.aborted) {
          return
        }
        const status = error.response?.status
        if (!status || status === 502 || status === 503 || status === 504 || error.code === 'ECONNABORTED') {
          toast.error('Cloud backend is still waking up. Please try Continue with Google again in a moment.')
        } else {
          toast.error(error.response?.data?.message || 'Google sign-in failed. Please try again.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    },
    [login, navigate, setIsLoading, setStatusMessage, submitControllerRef]
  )
}
