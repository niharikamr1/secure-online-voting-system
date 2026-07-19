import { Navigate, Outlet } from 'react-router-dom'
import useAuthStore from '@/store/authStore'
import { isTokenExpired } from '@/utils/token'
import { ROUTES } from '@/constants'

/**
 * Prevents authenticated users from reaching public pages (login, activate).
 * An authenticated admin goes to /admin/dashboard; a voter goes to /voter/dashboard.
 */
export default function GuestRoute() {
  const { isAuthenticated, user, token } = useAuthStore()

  if (isAuthenticated && token && !isTokenExpired(token)) {
    const destination =
      user?.role === 'ROLE_ADMIN' ? ROUTES.ADMIN.DASHBOARD : ROUTES.VOTER.DASHBOARD
    return <Navigate to={destination} replace />
  }

  return <Outlet />
}
