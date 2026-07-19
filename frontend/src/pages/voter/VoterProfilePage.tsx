import { useCallback, useEffect, useState } from 'react'
import { Building2, CheckCircle2, Clock, Hash, Mail, ShieldCheck, User, XCircle } from 'lucide-react'
import { Badge, Button, Card, ErrorBanner, Spinner } from '@/components/common'
import { voterProfileService } from '@/api/services/voterProfileService'
import type { VoterProfile } from '@/api/services/voterProfileService'

function formatDateTime(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

interface ProfileFieldProps {
  icon: React.ElementType
  label: string
  value: React.ReactNode
}

function ProfileField({ icon: Icon, label, value }: ProfileFieldProps) {
  return (
    <div className="flex items-start gap-4 py-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100">
        <Icon className="h-4 w-4 text-slate-500" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
        <div className="mt-0.5 text-sm font-medium text-slate-800">{value}</div>
      </div>
    </div>
  )
}

export default function VoterProfilePage() {
  const [profile, setProfile] = useState<VoterProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)

  const fetchProfile = useCallback(async () => {
    setIsLoading(true)
    setFetchError(null)
    try {
      const res = await voterProfileService.getProfile()
      if (!res.success) {
        setFetchError(res.message ?? 'Failed to load profile')
      } else {
        setProfile(res.data ?? null)
      }
    } catch {
      setFetchError('Failed to load profile. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchProfile()
  }, [fetchProfile])

  return (
    <div className="mx-auto max-w-2xl space-y-6">

      {/* ── Error banner ─────────────────────────────────────────────────────── */}
      {!isLoading && fetchError && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-5 py-4">
          <ErrorBanner message={fetchError} onDismiss={() => setFetchError(null)} />
          <div className="mt-3">
            <Button variant="secondary" size="sm" onClick={() => void fetchProfile()}>
              Retry
            </Button>
          </div>
        </div>
      )}

      {/* ── Profile card ─────────────────────────────────────────────────────── */}
      <Card padding="none" className="overflow-hidden">
        {/* Header strip */}
        <div className="border-b border-slate-100 bg-slate-50/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600">
              <ShieldCheck className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                {isLoading ? 'Loading…' : (profile?.fullName ?? '—')}
              </h2>
              <p className="text-xs text-slate-400">Voter Profile</p>
            </div>
          </div>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <Spinner size="sm" />
          </div>
        )}

        {/* Fields */}
        {!isLoading && !fetchError && profile && (
          <div className="divide-y divide-slate-50 px-6">
            <ProfileField
              icon={User}
              label="Full Name"
              value={profile.fullName}
            />
            <ProfileField
              icon={Hash}
              label="Voter ID"
              value={
                <span className="font-mono text-slate-700">{profile.voterId}</span>
              }
            />
            <ProfileField
              icon={Mail}
              label="Email Address"
              value={profile.email}
            />
            <ProfileField
              icon={Building2}
              label="Constituency"
              value={profile.constituency}
            />
            <ProfileField
              icon={profile.isActivated ? CheckCircle2 : XCircle}
              label="Account Status"
              value={
                profile.isActivated ? (
                  <Badge variant="success">Activated</Badge>
                ) : (
                  <Badge variant="warning">Pending Activation</Badge>
                )
              }
            />
            <ProfileField
              icon={Clock}
              label="Registration Date"
              value={formatDateTime(profile.registeredAt)}
            />
          </div>
        )}
      </Card>

      {/* ── Read-only notice ─────────────────────────────────────────────────── */}
      {!isLoading && !fetchError && profile && (
        <p className="text-center text-xs text-slate-400">
          Profile information is read-only. Contact the election authority to update your details.
        </p>
      )}

    </div>
  )
}
