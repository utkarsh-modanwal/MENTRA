import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { getAuthErrorMessage } from '../lib/auth-errors'
import { supabase, supabaseConfigurationError } from '../lib/supabase'

type AuthContextValue = {
  user: User | null
  session: Session | null
  isLoading: boolean
  configurationError: string | null
  sessionError: string | null
  acceptSession: (session: Session | null) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(Boolean(supabase))
  const [sessionError, setSessionError] = useState<string | null>(null)
  const acceptSession = useCallback((nextSession: Session | null) => {
    setSession(nextSession)
    setSessionError(null)
    setIsLoading(false)
  }, [])

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false)
      return
    }

    let active = true
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        acceptSession(nextSession)
      }
    })

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          setSessionError(getAuthErrorMessage(error))
        } else {
          acceptSession(data.session)
        }
        setIsLoading(false)
      })
      .catch((error: unknown) => {
        if (!active) return
        setSessionError(getAuthErrorMessage(error))
        setIsLoading(false)
      })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [acceptSession])

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        session,
        isLoading,
        configurationError: supabaseConfigurationError,
        sessionError,
        acceptSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.')
  }
  return context
}
