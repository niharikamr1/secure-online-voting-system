import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthState, AuthUser } from '@/types/auth.types'

/**
 * Single source of truth for authentication state.
 * Persisted to localStorage so the session survives a page refresh.
 * The token is included in persistence so Axios can read it on cold start
 * without an additional API call.
 */
const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      isAuthenticated: false,

      setAuth: (token: string, user: AuthUser) =>
        set({ token, user, isAuthenticated: true }),

      clearAuth: () =>
        set({ token: null, user: null, isAuthenticated: false }),
    }),
    {
      name: 'auth-storage',
    },
  ),
)

export default useAuthStore
