import axios from 'axios'
import useAuthStore from '@/store/authStore'

/**
 * Single shared Axios instance for the entire application.
 *
 * Dependency direction:  Component → Service → axios.ts → authStore
 * The authStore must NOT import from axios.ts or any service — that
 * would create a circular dependency.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL as string,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15_000,
})

/** Attach the JWT before every outbound request. */
apiClient.interceptors.request.use(
  (config) => {
    const { token } = useAuthStore.getState()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

/**
 * On 401: the stored token has expired or been invalidated on the server.
 * Clear local state and redirect to login.  Do NOT import a service here —
 * that would create the circular dep described above.
 */
apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      window.location.pathname !== '/login'
    ) {
      useAuthStore.getState().clearAuth()
      window.location.replace('/login')
    }
    return Promise.reject(error)
  },
)

export default apiClient
