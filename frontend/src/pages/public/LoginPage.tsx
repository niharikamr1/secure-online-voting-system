import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ArrowLeft, ShieldCheck, Loader2 } from 'lucide-react'
import { authService } from '@/api/services/authService'
import useAuthStore from '@/store/authStore'
import { decodeTokenPayload } from '@/utils/token'
import { ROUTES } from '@/constants'
import { PasswordInput } from '@/components/common'
import type { UserRole, AuthUser } from '@/types/auth.types'

// ── Validation schema — unchanged ─────────────────────────────────────────────

const loginSchema = z.object({
  userType: z.enum(['VOTER', 'ADMIN']),
  username: z.string().min(1, 'This field is required'),
  password: z.string().min(1, 'Password is required'),
})

type LoginFormData = z.infer<typeof loginSchema>

// ── Shared input class — keeps both fields consistent ─────────────────────────

const inputClass =
  'w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 ' +
  'placeholder-slate-400 transition-all duration-150 ' +
  'focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20'

// ─────────────────────────────────────────────────────────────────────────────

export default function LoginPage() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [apiError, setApiError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: 'onSubmit',
    reValidateMode: 'onBlur',
    defaultValues: { userType: 'VOTER', username: '', password: '' },
  })

  const selectedType = watch('userType')

  // ── Submit handler — unchanged ──────────────────────────────────────────────

  const onSubmit = async (data: LoginFormData) => {
    setApiError(null)
    try {
      const response = await authService.login(data)
      if (!response.success || !response.data) {
        setApiError(response.message ?? 'Login failed. Please try again.')
        return
      }
      const { token, role } = response.data
      const payload = decodeTokenPayload(token)
      const user: AuthUser = {
        username: (payload?.['sub'] as string | undefined) ?? data.username,
        role: role as UserRole,
      }
      setAuth(token, user)
      toast.success('Login successful')
      navigate(
        role === 'ROLE_ADMIN' ? ROUTES.ADMIN.DASHBOARD : ROUTES.VOTER.DASHBOARD,
        { replace: true },
      )
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      setApiError(
        axiosErr.response?.data?.message ?? 'An unexpected error occurred. Please try again.',
      )
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-[#1a1748] to-[#3730a3] px-4 pb-8 pt-16 sm:py-8">

      {/* ── Back to the landing page ───────────────────────────────────────── */}
      <Link
        to={ROUTES.HOME}
        className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-indigo-200
          transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:left-8 sm:top-6"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to home
      </Link>

      <div className="w-full max-w-[480px] animate-fade-in">

        {/* ── Branding (click → landing page) ────────────────────────────────── */}
        <div className="mb-8 text-center">
          <Link
            to={ROUTES.HOME}
            title="Go to home page"
            className="group inline-flex flex-col items-center rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-lg transition-transform group-hover:scale-105">
              <ShieldCheck className="h-7 w-7 text-[#3730a3]" aria-hidden="true" />
            </div>
            <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight text-white">
              Secure Online Voting System
            </h1>
          </Link>
          <p className="mt-2 text-sm text-indigo-200">Sign in to continue securely</p>
        </div>

        {/* ── Card ──────────────────────────────────────────────────────────── */}
        <div className="rounded-3xl bg-white px-8 py-10 shadow-xl ring-1 ring-slate-200 sm:px-10">

          {/* Role selector — segmented control */}
          <div className="mb-7 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {(['VOTER', 'ADMIN'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  reset({ userType: type, username: '', password: '' })
                  setApiError(null)
                }}
                className={`rounded-lg py-2.5 text-sm font-medium transition-all duration-150
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  selectedType === type
                    ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {type === 'VOTER' ? 'Voter' : 'Admin'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">

            {/* Voter ID / Admin Username */}
            <div>
              <label htmlFor="username" className="mb-2 block text-sm font-medium text-slate-700">
                {selectedType === 'ADMIN' ? 'Admin Username' : 'Voter ID'}
              </label>
              <input
                id="username"
                type="text"
                autoComplete={selectedType === 'ADMIN' ? 'username' : 'off'}
                placeholder={selectedType === 'ADMIN' ? 'Enter your username' : 'Enter your Voter ID'}
                {...register('username')}
                className={inputClass}
              />
              {errors.username && (
                <p className="mt-2 text-xs text-red-600" role="alert">
                  {selectedType === 'ADMIN' ? 'Admin Username' : 'Voter ID'} is required
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">
                Password
              </label>
              <PasswordInput
                id="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                {...register('password')}
                className={inputClass}
              />
              {errors.password && (
                <p className="mt-2 text-xs text-red-600" role="alert">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* API error banner */}
            {apiError && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-100"
              >
                {apiError}
              </div>
            )}

            {/* Sign In button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600
                px-4 py-4 text-sm font-semibold text-white shadow-sm transition-all duration-150
                hover:bg-indigo-700 active:scale-[0.99]
                focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2
                disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Signing in…
                </>
              ) : (
                'Sign In'
              )}
            </button>

          </form>
        </div>

        {/* ── Footer ────────────────────────────────────────────────────────── */}
        <div className="mt-6 border-t border-white/10 pt-5 text-center">
          <p className="text-sm text-indigo-200">First time here?</p>
          <a
            href={ROUTES.ACTIVATE}
            className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-white transition-colors hover:text-indigo-200"
          >
            Activate your account
            <span aria-hidden="true">→</span>
          </a>
        </div>

        {/* ── Trust indicator ───────────────────────────────────────────────── */}
        <div className="mt-5 flex items-center justify-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-indigo-300" aria-hidden="true" />
          <span className="text-xs text-indigo-300">Protected by secure JWT authentication</span>
        </div>

      </div>
    </div>
  )
}
