import axios from 'axios'

const apiClient = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

let abortController = new AbortController()
let isRedirecting = false

console.log('[apiClient] module loaded, isRedirecting=', isRedirecting)

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  console.log('[apiClient] request', config.url, 'token=', token ? 'present' : 'missing', 'isRedirecting=', isRedirecting)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  config.signal = abortController.signal
  return config
})

apiClient.interceptors.response.use(
  (response) => {
    console.log('[apiClient] response', response.config.url, response.status)
    const requestId = response.headers['x-request-id']
    if (requestId) console.debug(`[trace] request-id: ${requestId}`)
    return response
  },
  (error) => {
    console.log('[apiClient] error', error.config?.url, 'status=', error.response?.status, 'isRedirecting=', isRedirecting, 'isCanceled=', axios.isCancel(error))
    if (error.response?.status === 401 && !isRedirecting) {
      isRedirecting = true
      console.log('[apiClient] 401 detected — clearing token, aborting, redirecting to /login')
      localStorage.removeItem('access_token')
      localStorage.removeItem('auth_token')
      abortController.abort()
      abortController = new AbortController()
      window.location.href = '/login'
    }
    return Promise.reject(error)
  },
)

export default apiClient
