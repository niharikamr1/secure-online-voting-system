import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react'
import { authService } from '@/api/services/authService'
import { ROUTES } from '@/constants'
import { PasswordInput } from '@/components/common'

// ── Validation ────────────────────────────────────────────────────────────────

const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z\d\s]).{8,}$/

const schema = z
  .object({
    voterId: z.string().min(1, 'Voter ID is required'),
    aadhaarNumber: z
      .string()
      .regex(/^\d{12}$/, 'Aadhaar number must be exactly 12 digits'),
    password: z
      .string()
      .regex(
        PASSWORD_REGEX,
        'Min 8 characters with uppercase, lowercase, digit, and special character',
      ),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

type FormData = z.infer<typeof schema>

// ── Shared input class ────────────────────────────────────────────────────────

const inputClass =
  'w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 ' +
  'placeholder-slate-400 transition-all duration-150 ' +
  'focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20'

// ─────────────────────────────────────────────────────────────────────────────

export default function ActivateAccountPage() {
  const navigate = useNavigate()
  const [apiError, setApiError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: 'onSubmit',
    reValidateMode: 'onBlur',
  })

  const onSubmit = async (data: FormData) => {
    setApiError(null)
    try {
      const res = await authService.activateAccount(data)
      if (!res.success) {
        setApiError(res.message ?? 'Activation failed. Please try again.')
        return
      }
      toast.success('Account activated! You can now log in.')
      navigate(ROUTES.LOGIN, { replace: true })
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      setApiError(
        axiosErr.response?.data?.message ?? 'An unexpected error occurred. Please try again.',
      )
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-[#c7d2fe] to-[#eef2ff] px-4 pb-8 pt-16 sm:py-8">

      {/* ── Back to the landing page ───────────────────────────────────────── */}
      <Link
        to={ROUTES.HOME}
        className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-indigo-700
          transition-colors hover:text-indigo-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:left-8 sm:top-6"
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
            className="group inline-flex flex-col items-center rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1a1748] to-[#3730a3] shadow-lg transition-transform group-hover:scale-105">
              <ShieldCheck className="h-7 w-7 text-white" aria-hidden="true" />
            </div>
            <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight text-slate-900">
              Secure Online Voting System
            </h1>
          </Link>
          <p className="mt-2 text-sm text-indigo-500">
            Set up your password to access the voter portal
          </p>
        </div>

        {/* ── Card ──────────────────────────────────────────────────────────── */}
        <div className="rounded-3xl bg-white px-8 py-10 shadow-xl ring-1 ring-slate-200 sm:px-10">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">

            {/* Voter ID */}
            <div>
              <label htmlFor="voterId" className="mb-2 block text-sm font-medium text-slate-700">
                Voter ID
              </label>
              <input
                id="voterId"
                type="text"
                autoComplete="off"
                placeholder="Enter your Voter ID"
                {...register('voterId')}
                className={inputClass}
              />
              {errors.voterId && (
                <p className="mt-2 text-xs text-red-600" role="alert">
                  {errors.voterId.message}
                </p>
              )}
            </div>

            {/* Aadhaar Number */}
            <div>
              <label htmlFor="aadhaarNumber" className="mb-2 block text-sm font-medium text-slate-700">
                Aadhaar Number
              </label>
              <input
                id="aadhaarNumber"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={12}
                placeholder="12-digit Aadhaar number"
                {...register('aadhaarNumber')}
                className={inputClass}
              />
              {errors.aadhaarNumber && (
                <p className="mt-2 text-xs text-red-600" role="alert">
                  {errors.aadhaarNumber.message}
                </p>
              )}
            </div>

            {/* New Password */}
            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">
                New Password
              </label>
              <PasswordInput
                id="password"
                autoComplete="new-password"
                placeholder="Create a strong password"
                {...register('password')}
                className={inputClass}
              />
              {errors.password ? (
                <p className="mt-2 text-xs text-red-600" role="alert">
                  {errors.password.message}
                </p>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  Min 8 chars · uppercase · lowercase · digit · special character
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium text-slate-700">
                Confirm Password
              </label>
              <PasswordInput
                id="confirmPassword"
                autoComplete="new-password"
                placeholder="Re-enter your password"
                {...register('confirmPassword')}
                className={inputClass}
              />
              {errors.confirmPassword && (
                <p className="mt-2 text-xs text-red-600" role="alert">
                  {errors.confirmPassword.message}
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

            {/* Submit */}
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
                  Activating…
                </>
              ) : (
                'Activate Account'
              )}
            </button>

          </form>
        </div>

        {/* ── Footer ────────────────────────────────────────────────────────── */}
        <div className="mt-6 border-t border-indigo-200 pt-5 text-center">
          <p className="text-sm text-slate-500">Already activated?</p>
          <Link
            to={ROUTES.LOGIN}
            className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-700"
          >
            Sign in to your account
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* ── Trust indicator ───────────────────────────────────────────────── */}
        <div className="mt-5 flex items-center justify-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
          <span className="text-xs text-indigo-400">Protected by secure JWT authentication</span>
        </div>

      </div>
    </div>
  )
}
