import type { AuthToken } from '@domain/entities/AuthToken'
import type { AuthRepository } from '@domain/repositories/AuthRepository'
import { fetchToken, refreshAccessToken } from '../api/authApi'
import { toAuthToken } from '../mappers/authMapper'

const STORAGE_KEY = 'auth_token'

export class AuthRepositoryImpl implements AuthRepository {
  async login(username: string, password: string): Promise<AuthToken> {
    const dto = await fetchToken(username, password)
    const token = toAuthToken(dto)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(token))
    localStorage.setItem('access_token', token.accessToken)
    return token
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem('access_token')
  }

  getStoredToken(): AuthToken | null {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    try {
      return JSON.parse(raw) as AuthToken
    } catch {
      return null
    }
  }

  async refreshToken(token: string): Promise<AuthToken> {
    const dto = await refreshAccessToken(token)
    const authToken = toAuthToken(dto)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(authToken))
    localStorage.setItem('access_token', authToken.accessToken)
    return authToken
  }
}
