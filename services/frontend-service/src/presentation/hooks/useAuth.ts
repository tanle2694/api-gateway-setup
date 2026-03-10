import { useState } from 'react'
import { useAuthContext } from '../context/AuthContext'

export function useAuth() {
  const { login, logout, isAuthenticated, token } = useAuthContext()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleLogin = async (username: string, password: string) => {
    setLoading(true)
    setError(null)
    try {
      await login(username, password)
    } catch {
      setError('AUTHENTICATION FAILED — INVALID CREDENTIALS')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    logout()
  }

  return { handleLogin, handleLogout, isAuthenticated, token, loading, error }
}
