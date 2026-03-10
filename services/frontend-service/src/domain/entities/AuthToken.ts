export interface AuthToken {
  accessToken: string
  refreshToken: string
  expiresIn: number
  tokenType: string
}

export interface AuthUser {
  username: string
  token: AuthToken
}
