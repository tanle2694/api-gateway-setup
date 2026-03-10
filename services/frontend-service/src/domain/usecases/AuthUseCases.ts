import type { AuthToken } from '../entities/AuthToken'
import type { AuthRepository } from '../repositories/AuthRepository'

export class AuthUseCases {
  constructor(private readonly repo: AuthRepository) {}

  login(username: string, password: string): Promise<AuthToken> {
    return this.repo.login(username, password)
  }

  logout(): void {
    this.repo.logout()
  }

  getStoredToken(): AuthToken | null {
    return this.repo.getStoredToken()
  }

  isAuthenticated(): boolean {
    return this.repo.getStoredToken() !== null
  }
}
