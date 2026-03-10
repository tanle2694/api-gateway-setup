import type { AuthToken } from '../entities/AuthToken'

export interface AuthRepository {
  login(username: string, password: string): Promise<AuthToken>
  logout(): void
  getStoredToken(): AuthToken | null
  refreshToken(token: string): Promise<AuthToken>
}
