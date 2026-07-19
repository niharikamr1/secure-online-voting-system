import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import useAuthStore from '@/store/authStore'
import { authService } from '@/api/services/authService'
import { ROUTES } from '@/constants'

export function useLogout() {
  const { clearAuth } = useAuthStore()
  const navigate = useNavigate()

  return async () => {
    try {
      await authService.logout()
    } catch {
      // proceed with local logout even if the server call fails
    } finally {
      clearAuth()
      toast.success('Logged out successfully')
      navigate(ROUTES.LOGIN, { replace: true })
    }
  }
}
