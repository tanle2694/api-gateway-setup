// AuthContext bridges the domain's AuthUseCases with React's component tree.
// It holds the current token in state and exposes login/logout actions.
// Instantiated once at module level — no re-creation on re-renders.
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import type { AuthToken } from '@domain/entities/AuthToken'
import { AuthUseCases } from '@domain/usecases/AuthUseCases'
import { AuthRepositoryImpl } from '@data/repositories/AuthRepositoryImpl'

interface AuthContextValue {
  token: AuthToken | null
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

// Module-level singleton — wires use case to its repository implementation.
const authUseCases = new AuthUseCases(new AuthRepositoryImpl())

export function AuthProvider({ children }: { children: ReactNode }) {
  // Initialise from localStorage so auth survives page refresh.
  const [token, setToken] = useState<AuthToken | null>(() => authUseCases.getStoredToken())

  const login = useCallback(async (username: string, password: string) => {
    const t = await authUseCases.login(username, password)
    setToken(t)
  }, [])

  const logout = useCallback(() => {
    authUseCases.logout()
    setToken(null)
  }, [])

  return (
    <AuthContext.Provider value={{ token, login, logout, isAuthenticated: token !== null }}>
      {children}
    </AuthContext.Provider>
  )
}

// Throws if called outside AuthProvider — ensures consumers are always wrapped correctly.
export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuthContext must be used inside AuthProvider')
  return ctx
}
