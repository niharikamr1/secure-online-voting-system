export type UserRole = 'ROLE_ADMIN' | 'ROLE_VOTER'

export interface AuthUser {
  username: string
  role: UserRole
}

export interface AuthState {
  token: string | null
  user: AuthUser | null
  isAuthenticated: boolean
  setAuth: (token: string, user: AuthUser) => void
  clearAuth: () => void
}
