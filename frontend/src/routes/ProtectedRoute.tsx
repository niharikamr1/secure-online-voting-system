import { Navigate, Outlet } from 'react-router-dom'
import useAuthStore from '@/store/authStore'
import { isTokenExpired } from '@/utils/token'
import { ROUTES } from '@/constants'
import type { UserRole } from '@/types/auth.types'

interface ProtectedRouteProps {
  requiredRole: UserRole
}

/**
 * Guards a group of routes behind authentication + role checks.
 *
 * Decision matrix:
 *   Not authenticated or token expired → /login
 *   Authenticated but wrong role       → their own section (not /login)
 *   Authenticated + correct role       → render child routes via <Outlet>
 */
export default function ProtectedRoute({ requiredRole }: ProtectedRouteProps) {
  const { isAuthenticated, user, token } = useAuthStore()

  if (!isAuthenticated || !token || isTokenExpired(token)) {
    return <Navigate to={ROUTES.LOGIN} replace />
  }

  if (user?.role !== requiredRole) {
    const fallback =
      user?.role === 'ROLE_ADMIN'
        ? ROUTES.ADMIN.DASHBOARD
        : ROUTES.VOTER.DASHBOARD
    return <Navigate to={fallback} replace />
  }

  return <Outlet />
}
