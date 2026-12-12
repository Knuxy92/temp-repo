import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { getSession, signIn, signOut, type Session } from '@/lib/auth'

interface LoginOutcome {
  ok: boolean
  error?: string
}

interface AuthContextValue {
  session: Session | null
  authenticated: boolean
  login: (username: string, password: string, remember: boolean) => Promise<LoginOutcome>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => getSession())

  const login = useCallback(
    async (username: string, password: string, remember: boolean): Promise<LoginOutcome> => {
      const result = await signIn(username, password, remember)
      if (!result.ok) return { ok: false, error: result.error }

      setSession(result.session)
      return { ok: true }
    },
    [],
  )

  const logout = useCallback(() => {
    signOut()
    setSession(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ session, authenticated: session !== null, login, logout }),
    [session, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth ต้องถูกเรียกภายใน AuthProvider')
  }

  return context
}
