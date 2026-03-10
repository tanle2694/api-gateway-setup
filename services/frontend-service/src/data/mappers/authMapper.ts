import type { AuthToken } from '@domain/entities/AuthToken'

export interface TokenDTO {
  access_token: string
  refresh_token: string
  expires_in: number
  token_type: string
}

export function toAuthToken(dto: TokenDTO): AuthToken {
  return {
    accessToken: dto.access_token,
    refreshToken: dto.refresh_token,
    expiresIn: dto.expires_in,
    tokenType: dto.token_type,
  }
}
