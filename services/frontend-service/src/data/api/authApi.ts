import apiClient from './apiClient'
import type { TokenDTO } from '../mappers/authMapper'

export async function fetchToken(username: string, password: string): Promise<TokenDTO> {
  const params = new URLSearchParams({
    grant_type: 'password',
    client_id: import.meta.env.VITE_CLIENT_ID ?? 'kong-api',
    username,
    password,
  })
  const { data } = await apiClient.post<TokenDTO>('/auth/token', params, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
  return data
}

export async function refreshAccessToken(refreshToken: string): Promise<TokenDTO> {
  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: import.meta.env.VITE_CLIENT_ID ?? 'kong-api',
    refresh_token: refreshToken,
  })
  const { data } = await apiClient.post<TokenDTO>('/auth/token', params, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
  return data
}
