import { useCallback, useEffect, useMemo, useState, type ElementType } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  Award,
  BarChart2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Plus,
  UserCheck,
  UserPlus,
  Users,
  Vote,
} from 'lucide-react'
import { Badge, Button, Card, ErrorBanner, Spinner } from '@/components/common'
import useAuthStore from '@/store/authStore'
import { ROUTES } from '@/constants'
import type { BadgeProps } from '@/components/common'
import { electionService } from '@/api/services/electionService'
import type { ElectionItem, ElectionStatus } from '@/api/services/electionService'
import { voterService } from '@/api/services/voterService'
import type { VoterItem } from '@/api/services/voterService'
import { candidateService } from '@/api/services/candidateService'
import type { CandidateItem } from '@/api/services/candidateService'
import { auditLogService } from '@/api/services/auditLogService'
import type { AuditLogItem } from '@/api/services/auditLogService'

// ── Static (navigation only — no data) ───────────────────────────────────────

const QUICK_ACTIONS = [
  { label: 'Create Election', to: ROUTES.ADMIN.ELECTIONS,  icon: Plus,      desc: 'Set up a new election'      },
  { label: 'Add Candidate',   to: ROUTES.ADMIN.CANDIDATES, icon: UserPlus,  desc: 'Register a candidate'       },
  { label: 'Register Voter',  to: ROUTES.ADMIN.VOTERS,     icon: Users,     desc: 'Add a voter to the system'  },
  { label: 'Publish Results', to: ROUTES.ADMIN.RESULTS,    icon: BarChart2, desc: 'Publish election results'   },
] as const

const STATUS_BADGE: Record<ElectionStatus, BadgeProps['variant']> = {
  ACTIVE:    'success',
  DRAFT:     'warning',
  CLOSED:    'danger',
  PUBLISHED: 'info',
}

// ── Audit log display config ──────────────────────────────────────────────────

interface ActionStyle {
  icon: ElementType
  iconBg: string
  iconColor: string
  label: string
}

const ACTION_CONFIG: Record<string, ActionStyle> = {
  ELECTION_CREATED:  { icon: CalendarDays, iconBg: 'bg-indigo-50',    iconColor: 'text-indigo-600',    label: 'Election created'   },
  ELECTION_OPENED:   { icon: CalendarDays, iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600', label: 'Election opened'    },
  ELECTION_CLOSED:   { icon: CalendarDays, iconBg: 'bg-slate-100',  iconColor: 'text-slate-500',   label: 'Election closed'    },
  RESULTS_PUBLISHED: { icon: Award,        iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600', label: 'Results published'  },
  VOTE_CAST:         { icon: Vote,         iconBg: 'bg-indigo-50',    iconColor: 'text-indigo-600',    label: 'Vote cast'          },
  ACCOUNT_ACTIVATED: { icon: CheckCircle2, iconBg: 'bg-amber-50',   iconColor: 'text-amber-600',   label: 'Account activated'  },
  ACCOUNT_LOCKED:    { icon: Activity,     iconBg: 'bg-red-50',     iconColor: 'text-red-600',     label: 'Account locked'     },
  LOGIN_SUCCESS:     { icon: UserCheck,    iconBg: 'bg-slate-100',  iconColor: 'text-slate-500',   label: 'Login success'      },
  LOGIN_FAILED:      { icon: Activity,     iconBg: 'bg-red-50',     iconColor: 'text-red-600',     label: 'Login failed'       },
  LOGOUT:            { icon: UserCheck,    iconBg: 'bg-slate-100',  iconColor: 'text-slate-500',   label: 'Logout'             },
}

const FALLBACK_ACTION_STYLE: ActionStyle = {
  icon: Activity,
  iconBg: 'bg-slate-100',
  iconColor: 'text-slate-500',
  label: '',
}

function getActionStyle(action: string): ActionStyle {
  const cfg = ACTION_CONFIG[action]
  if (cfg) return cfg
  const label = action
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
  return { ...FALLBACK_ACTION_STYLE, label }
}

// ── Date helpers ──────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function formatActivityTime(iso: string): string {
  const date = new Date(iso)
  if (isNaN(date.getTime())) return '—'
  const now = new Date()
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const itemMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  if (itemMidnight === todayMidnight) return `Today • ${time}`
  if (itemMidnight === todayMidnight - 86_400_000) return `Yesterday • ${time}`
  return formatDate(iso) + ` • ${time}`
}

// ─────────────────────────────────────────────────────────────────────────────

export default function AdminDashboardPage() {
  const user = useAuthStore((s) => s.user)

  const [elections, setElections] = useState<ElectionItem[]>([])
  const [voters, setVoters] = useState<VoterItem[]>([])
  const [candidates, setCandidates] = useState<CandidateItem[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    setFetchError(null)
    try {
      const [electionsRes, votersRes, candidatesRes, auditRes] = await Promise.all([
        electionService.getAll(),
        voterService.getAll(),
        candidateService.getAll(),
        auditLogService.getAll(),
      ])
      const firstFailure =
        (!electionsRes.success && electionsRes.message) ||
        (!votersRes.success && votersRes.message) ||
        (!candidatesRes.success && candidatesRes.message) ||
        (!auditRes.success && auditRes.message)
      if (firstFailure) {
        setFetchError(typeof firstFailure === 'string' ? firstFailure : 'Failed to load dashboard data')
      } else {
        setElections(electionsRes.data ?? [])
        setVoters(votersRes.data ?? [])
        setCandidates(candidatesRes.data ?? [])
        setAuditLogs(auditRes.data ?? [])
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

  // ── Derived data ─────────────────────────────────────────────────────────────

  const activeElections = useMemo(
    () => elections.filter((e) => e.status === 'ACTIVE').length,
    [elections],
  )

  const recentElections = useMemo(
    () =>
      [...elections]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5),
    [elections],
  )

  const recentActivity = useMemo(
    () =>
      [...auditLogs]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5),
    [auditLogs],
  )

  // KPI display values: '—' while loading or when an error prevents real data
  const noData = isLoading || fetchError !== null
  const kpiStats = [
    {
      label: 'Total Elections',
      value: noData ? '—' : elections.length.toLocaleString(),
      subtitle: 'All time',
      icon: Vote,
      iconBg: 'bg-indigo-50',
      iconColor: 'text-indigo-600',
    },
    {
      label: 'Active Elections',
      value: noData ? '—' : activeElections.toLocaleString(),
      subtitle: 'Currently running',
      icon: Activity,
      iconBg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
    },
    {
      label: 'Registered Voters',
      value: noData ? '—' : voters.length.toLocaleString(),
      subtitle: 'Across all constituencies',
      icon: Users,
      iconBg: 'bg-violet-50',
      iconColor: 'text-violet-600',
    },
    {
      label: 'Candidates',
      value: noData ? '—' : candidates.length.toLocaleString(),
      subtitle: 'Across all elections',
      icon: UserCheck,
      iconBg: 'bg-amber-50',
      iconColor: 'text-amber-600',
    },
  ]

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-7xl space-y-8">

      {/* ── Section 1: Dashboard header ──────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Welcome back,{' '}
            <span className="font-medium text-slate-700">{user?.username ?? 'Admin'}</span>
            {' '}— manage elections, candidates and monitor the voting system.
          </p>
        </div>
        <time
          dateTime={new Date().toISOString().split('T')[0]}
          className="shrink-0 pt-1 text-sm text-slate-400"
        >
          {new Date().toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </time>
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

      {/* ── Section 2: KPI stat cards ────────────────────────────────────────── */}
      <section aria-label="Key statistics">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {kpiStats.map((stat) => (
            <Card key={stat.label} padding="md">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                  <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{stat.subtitle}</p>
                </div>
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${stat.iconBg}`}
                  aria-hidden="true"
                >
                  <stat.icon className={`h-5 w-5 ${stat.iconColor}`} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* ── Sections 3 & 4: Quick actions + Recent activity ──────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

        {/* Quick Actions — static navigation, no data needed */}
        <section aria-label="Quick actions">
          <Card padding="none" className="overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="text-sm font-semibold text-slate-900">Quick Actions</h2>
              <p className="mt-0.5 text-xs text-slate-400">Common administrative tasks</p>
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
                      className="h-4 w-4 shrink-0 text-slate-300 opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        {/* Recent Activity */}
        <section aria-label="Recent activity" className="lg:col-span-2">
          <Card padding="none" className="overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="text-sm font-semibold text-slate-900">Recent Activity</h2>
              <p className="mt-0.5 text-xs text-slate-400">Latest actions across the system</p>
            </div>

            {isLoading && (
              <div className="flex items-center justify-center py-12">
                <Spinner size="sm" />
              </div>
            )}

            {!isLoading && fetchError && (
              <p className="px-6 py-8 text-center text-xs text-slate-400">
                Activity unavailable
              </p>
            )}

            {!isLoading && !fetchError && recentActivity.length === 0 && (
              <p className="px-6 py-8 text-center text-xs text-slate-400">
                No recent activity recorded
              </p>
            )}

            {!isLoading && !fetchError && recentActivity.length > 0 && (
              <ul role="list" className="divide-y divide-slate-50">
                {recentActivity.map((log) => {
                  const style = getActionStyle(log.action)
                  const IconComp = style.icon
                  return (
                    <li key={log.logId} className="flex items-start gap-4 px-6 py-4">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.iconBg}`}
                        aria-hidden="true"
                      >
                        <IconComp className={`h-4 w-4 ${style.iconColor}`} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900">{style.label}</p>
                        <p className="truncate text-xs text-slate-500">
                          {log.actorType} · {log.actorId}
                        </p>
                      </div>
                      <time
                        dateTime={log.createdAt}
                        className="flex shrink-0 items-center gap-1 text-xs text-slate-400"
                      >
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {formatActivityTime(log.createdAt)}
                      </time>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>
        </section>
      </div>

      {/* ── Section 5: Recent elections table ────────────────────────────────── */}
      <section aria-label="Recent elections">
        <Card padding="none" className="overflow-hidden">
          <div className="border-b border-slate-100 px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Recent Elections</h2>
                <p className="mt-0.5 text-xs text-slate-400">Overview of the latest elections</p>
              </div>
              <Link
                to={ROUTES.ADMIN.ELECTIONS}
                className="text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-700"
              >
                View all →
              </Link>
            </div>
          </div>

          {isLoading && (
            <div className="flex items-center justify-center py-12">
              <Spinner size="sm" />
            </div>
          )}

          {!isLoading && fetchError && (
            <p className="px-6 py-8 text-center text-xs text-slate-400">
              Election data unavailable
            </p>
          )}

          {!isLoading && !fetchError && recentElections.length === 0 && (
            <p className="px-6 py-8 text-center text-xs text-slate-400">
              No elections have been created yet
            </p>
          )}

          {!isLoading && !fetchError && recentElections.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full">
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
                      className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400"
                    >
                      Start Date
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400"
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
                  {recentElections.map((election) => (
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
                        <Badge variant={STATUS_BADGE[election.status]}>
                          {election.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 align-middle text-sm text-slate-500">
                        {formatDate(election.startTime)}
                      </td>
                      <td className="px-4 py-4 align-middle text-sm text-slate-500">
                        {formatDate(election.endTime)}
                      </td>
                      <td className="py-4 pl-4 pr-6 align-middle">
                        <Link
                          to={ROUTES.ADMIN.ELECTIONS}
                          className="text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-700"
                          aria-label={`Manage ${election.electionName}`}
                        >
                          Manage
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
