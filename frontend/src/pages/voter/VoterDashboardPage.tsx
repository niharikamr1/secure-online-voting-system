import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, Calendar, CheckCircle2, ChevronRight, MapPin, Trophy, UserCircle, Vote } from 'lucide-react'
import { Badge, Button, Card, ErrorBanner, Spinner } from '@/components/common'
import useAuthStore from '@/store/authStore'
import { ROUTES } from '@/constants'
import { voterProfileService } from '@/api/services/voterProfileService'
import type { VoterProfile } from '@/api/services/voterProfileService'
import { electionService } from '@/api/services/electionService'
import type { ElectionItem } from '@/api/services/electionService'

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

const QUICK_ACTIONS = [
  { label: 'Cast Your Vote', to: ROUTES.VOTER.VOTE,    icon: Vote,       desc: 'Vote in an active election' },
  { label: 'My Profile',     to: ROUTES.VOTER.PROFILE, icon: UserCircle, desc: 'View your voter details'    },
] as const

export default function VoterDashboardPage() {
  const user = useAuthStore((s) => s.user)

  const [profile, setProfile] = useState<VoterProfile | null>(null)
  const [elections, setElections] = useState<ElectionItem[]>([])
  const [votedSet, setVotedSet] = useState<Set<number>>(new Set())
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    setFetchError(null)
    try {
      const [profileRes, electionsRes] = await Promise.all([
        voterProfileService.getProfile(),
        electionService.getAvailableForVoter(),
      ])
      const firstFailure =
        (!profileRes.success && profileRes.message) ||
        (!electionsRes.success && electionsRes.message)
      if (firstFailure) {
        setFetchError(typeof firstFailure === 'string' ? firstFailure : 'Failed to load dashboard data')
        return
      }
      setProfile(profileRes.data ?? null)
      const all = electionsRes.data ?? []
      setElections(all)

      // Fetch participation for active elections to show correct vote status
      const active = all.filter((e) => e.status === 'ACTIVE')
      if (active.length > 0) {
        const results = await Promise.allSettled(
          active.map((e) => voterProfileService.getParticipationStatus(e.electionId)),
        )
        const voted = new Set<number>()
        active.forEach((e, idx) => {
          const r = results[idx]
          if (r.status === 'fulfilled' && r.value.success && r.value.data?.hasVoted) {
            voted.add(e.electionId)
          }
        })
        setVotedSet(voted)
      }
    } catch {
      setFetchError('Failed to load dashboard data. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchData()
  }, [fetchData])

  const activeElections = useMemo(
    () =>
      elections
        .filter((e) => e.status === 'ACTIVE')
        .sort((a, b) => a.endTime.localeCompare(b.endTime)),
    [elections],
  )

  const publishedElections = useMemo(
    () =>
      elections
        .filter((e) => e.status === 'PUBLISHED')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [elections],
  )

  const recentPublished = publishedElections.slice(0, 5)
  const voterName = profile?.fullName ?? user?.username ?? 'Voter'
  const noData = isLoading || fetchError !== null

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      {/* ── Welcome greeting ─────────────────────────────────────────────────── */}
      <div>
        <p className="text-base text-slate-500">
          Welcome back,{' '}
          <span className="font-semibold text-indigo-600">{voterName}</span>
        </p>
        {profile?.constituency && (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            {profile.constituency}
          </p>
        )}
      </div>

      {/* ── Fetch error banner ────────────────────────────────────────────────── */}
      {!isLoading && fetchError && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-5 py-4">
          <ErrorBanner message={fetchError} onDismiss={() => setFetchError(null)} />
          <div className="mt-3">
            <Button variant="secondary" size="sm" onClick={() => void fetchData()}>
              Retry
            </Button>
          </div>
        </div>
      )}

      {/* ── KPI cards ────────────────────────────────────────────────────────── */}
      <section aria-label="Election summary">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* Active Elections */}
          <Card padding="md">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-emerald-600">Active Elections</p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  {noData ? '—' : activeElections.length.toLocaleString()}
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <p className="text-xs text-slate-400">Open for voting</p>
                  <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                    Active
                  </span>
                </div>
              </div>
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50"
                aria-hidden="true"
              >
                <Activity className="h-5 w-5 text-emerald-600" />
              </div>
            </div>
          </Card>

          {/* Published Results */}
          <Card padding="md">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-indigo-600">Published Results</p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  {noData ? '—' : publishedElections.length.toLocaleString()}
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <p className="text-xs text-slate-400">Available to view</p>
                  <span className="flex items-center gap-1 text-xs font-medium text-indigo-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" aria-hidden="true" />
                    Published
                  </span>
                </div>
              </div>
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50"
                aria-hidden="true"
              >
                <Trophy className="h-5 w-5 text-indigo-600" />
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* ── Quick Actions + Active Elections ─────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

        {/* Quick Actions */}
        <section aria-label="Quick actions">
          <Card padding="none" className="overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="text-sm font-semibold text-slate-900">Quick Actions</h2>
              <p className="mt-0.5 text-xs text-slate-400">Common voter tasks</p>
            </div>
            <ul role="list" className="divide-y divide-slate-50">
              {QUICK_ACTIONS.map((action) => (
                <li key={action.label}>
                  <Link
                    to={action.to}
                    className="group flex items-center gap-4 px-6 py-4 transition-all duration-150 hover:bg-slate-50 focus:outline-none focus-visible:bg-slate-50"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50">
                      <action.icon className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-800">{action.label}</p>
                      <p className="text-xs text-slate-400">{action.desc}</p>
                    </div>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        {/* Active Elections */}
        <section aria-label="Active elections" className="lg:col-span-2">
          <Card padding="none" className="overflow-hidden">
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Active Elections</h2>
                <p className="mt-0.5 text-xs text-slate-400">Elections currently open for voting</p>
              </div>
              <Link
                to={ROUTES.VOTER.VOTE}
                className="shrink-0 text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-700"
              >
                View All
              </Link>
            </div>

            {isLoading && (
              <div className="flex items-center justify-center py-12">
                <Spinner size="sm" />
              </div>
            )}

            {!isLoading && fetchError && (
              <p className="px-6 py-8 text-center text-xs text-slate-400">Data unavailable</p>
            )}

            {!isLoading && !fetchError && activeElections.length === 0 && (
              <p className="px-6 py-8 text-center text-xs text-slate-400">
                No active elections at this time
              </p>
            )}

            {!isLoading && !fetchError && activeElections.length > 0 && (
              <ul role="list" className="divide-y divide-slate-50">
                {activeElections.map((election) => (
                  <li
                    key={election.electionId}
                    className="flex items-center gap-3 px-6 py-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        className="truncate text-sm font-semibold text-slate-900"
                        title={election.electionName}
                      >
                        {election.electionName}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                        <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                        Ends {formatDate(election.endTime)}
                      </p>
                    </div>
                    <Badge variant="success">Active</Badge>
                    {votedSet.has(election.electionId) ? (
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Voted
                      </span>
                    ) : (
                      <Link
                        to={ROUTES.VOTER.VOTE}
                        className="shrink-0 rounded-lg bg-[#1e3a8a] px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#1e40af] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                        aria-label={`Vote in ${election.electionName}`}
                      >
                        Vote Now →
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      </div>

      {/* ── Published Results ─────────────────────────────────────────────────── */}
      <section aria-label="Published results">
        <Card padding="none" className="overflow-hidden">
          <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Published Results</h2>
              <p className="mt-0.5 text-xs text-slate-400">Election results available to view</p>
            </div>
            <Link
              to={ROUTES.VOTER.RESULTS_LIST}
              className="shrink-0 text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-700"
            >
              View All
            </Link>
          </div>

          {isLoading && (
            <div className="flex items-center justify-center py-12">
              <Spinner size="sm" />
            </div>
          )}

          {!isLoading && fetchError && (
            <p className="px-6 py-8 text-center text-xs text-slate-400">Data unavailable</p>
          )}

          {!isLoading && !fetchError && recentPublished.length === 0 && (
            <p className="px-6 py-8 text-center text-xs text-slate-400">
              No published results yet
            </p>
          )}

          {!isLoading && !fetchError && recentPublished.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full" aria-label="Published election results">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60">
                    <th
                      scope="col"
                      className="py-3 pl-6 pr-4 text-left text-xs font-medium uppercase tracking-wide text-slate-400"
                    >
                      Election
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400"
                    >
                      Status
                    </th>
                    <th
                      scope="col"
                      className="hidden px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400 sm:table-cell"
                    >
                      Start Date
                    </th>
                    <th
                      scope="col"
                      className="hidden px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400 md:table-cell"
                    >
                      End Date
                    </th>
                    <th
                      scope="col"
                      className="py-3 pl-4 pr-6 text-left text-xs font-medium uppercase tracking-wide text-slate-400"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {recentPublished.map((election) => (
                    <tr
                      key={election.electionId}
                      className="transition-all duration-150 hover:bg-slate-50/80"
                    >
                      <td className="max-w-[200px] py-4 pl-6 pr-4 align-middle">
                        <span
                          className="block truncate text-sm font-medium text-slate-900"
                          title={election.electionName}
                        >
                          {election.electionName}
                        </span>
                      </td>
                      <td className="px-4 py-4 align-middle">
                        <Badge variant="info">Published</Badge>
                      </td>
                      <td className="hidden px-4 py-4 align-middle text-sm text-slate-500 sm:table-cell">
                        {formatDate(election.startTime)}
                      </td>
                      <td className="hidden px-4 py-4 align-middle text-sm text-slate-500 md:table-cell">
                        {formatDate(election.endTime)}
                      </td>
                      <td className="py-4 pl-4 pr-6 align-middle">
                        <Link
                          to={ROUTES.VOTER.RESULTS(election.electionId)}
                          className="text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-700 focus:outline-none focus-visible:underline"
                          aria-label={`View results for ${election.electionName}`}
                        >
                          View Results
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>

    </div>
  )
}
