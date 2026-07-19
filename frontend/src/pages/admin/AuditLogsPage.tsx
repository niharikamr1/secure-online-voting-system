import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ChevronUp,
  ClipboardList,
  Search,
} from 'lucide-react'
import { Button, Card, EmptyState, ErrorBanner, Spinner } from '@/components/common'
import { cn } from '@/utils/cn'
import { auditLogService } from '@/api/services/auditLogService'
import type { AuditLogItem } from '@/api/services/auditLogService'

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_SIZE = 10

type SortKey = 'createdAt' | 'actorId' | 'action'

const ACTOR_BADGE: Record<string, string> = {
  ADMIN: 'bg-indigo-100 text-indigo-700',
  VOTER: 'bg-slate-100 text-slate-600',
}

const ACTION_CLS: Record<string, string> = {
  LOGIN_SUCCESS:     'bg-green-100 text-green-700',
  ACCOUNT_ACTIVATED: 'bg-green-100 text-green-700',
  VOTE_CAST:         'bg-indigo-100 text-indigo-700',
  ELECTION_CREATED:  'bg-indigo-100 text-indigo-700',
  RESULTS_PUBLISHED: 'bg-indigo-100 text-indigo-700',
  LOGOUT:            'bg-slate-100 text-slate-600',
  ELECTION_CLOSED:   'bg-orange-100 text-orange-700',
  LOGIN_FAILED:      'bg-red-100 text-red-600',
  ACCOUNT_LOCKED:    'bg-red-100 text-red-600',
}
const ACTION_DEFAULT_CLS = 'bg-slate-100 text-slate-600'

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDateTime(iso: string): string {
  return (
    new Date(iso).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }) +
    ' • ' +
    new Date(iso).toLocaleTimeString('en-GB', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
  )
}

function formatAction(action: string): string {
  return action
    .split('_')
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(' ')
}

// ── Sortable column header ────────────────────────────────────────────────────

interface SortableHeaderProps {
  label: string
  sortK: SortKey
  currentKey: SortKey
  currentDir: 'asc' | 'desc'
  onSort: (key: SortKey) => void
  className?: string
}

function SortableHeader({
  label,
  sortK,
  currentKey,
  currentDir,
  onSort,
  className,
}: SortableHeaderProps) {
  const isActive = sortK === currentKey

  return (
    <th scope="col" className={cn('py-3 text-left', className)}>
      <button
        type="button"
        onClick={() => onSort(sortK)}
        className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-slate-500 hover:text-slate-700 focus:outline-none focus-visible:text-slate-700"
        aria-sort={isActive ? (currentDir === 'asc' ? 'ascending' : 'descending') : 'none'}
      >
        {label}
        {isActive ? (
          currentDir === 'asc' ? (
            <ChevronUp className="h-3 w-3 text-indigo-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3 w-3 text-indigo-500" aria-hidden="true" />
          )
        ) : (
          <ChevronsUpDown className="h-3 w-3 opacity-40" aria-hidden="true" />
        )}
      </button>
    </th>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)

  // ── Filter / sort / page ───────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('')
  const [actorTypeFilter, setActorTypeFilter] = useState('ALL')
  const [actionFilter, setActionFilter] = useState('ALL')
  const [sortKey, setSortKey] = useState<SortKey>('createdAt')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setIsLoading(true)
    setFetchError(null)
    try {
      const res = await auditLogService.getAll()
      if (res.success) {
        setLogs(res.data ?? [])
      } else {
        setFetchError(res.message ?? 'Failed to load audit logs')
      }
    } catch {
      setFetchError('Failed to load data. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchData()
  }, [fetchData])

  // ── Derived action options (from actual data) ──────────────────────────────
  const actionOptions = useMemo(
    () => [...new Set(logs.map((l) => l.action))].sort(),
    [logs],
  )

  // ── Derived: filtered → sorted → paginated ─────────────────────────────────
  const filtered = useMemo(() => {
    let result = [...logs]

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      result = result.filter(
        (l) =>
          l.actorId.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q),
      )
    }

    if (actorTypeFilter !== 'ALL') {
      result = result.filter((l) => l.actorType === actorTypeFilter)
    }

    if (actionFilter !== 'ALL') {
      result = result.filter((l) => l.action === actionFilter)
    }

    result.sort((a, b) => {
      let cmp = 0
      switch (sortKey) {
        case 'createdAt':
          cmp = a.createdAt.localeCompare(b.createdAt)
          break
        case 'actorId':
          cmp = a.actorId.localeCompare(b.actorId)
          break
        case 'action':
          cmp = a.action.localeCompare(b.action)
          break
      }
      return sortDir === 'asc' ? cmp : -cmp
    })

    return result
  }, [logs, searchQuery, actorTypeFilter, actionFilter, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const clampedPage = Math.min(page, totalPages)
  const displayed = filtered.slice((clampedPage - 1) * PAGE_SIZE, clampedPage * PAGE_SIZE)
  const hasFilters =
    searchQuery.trim() !== '' || actorTypeFilter !== 'ALL' || actionFilter !== 'ALL'

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
    setPage(1)
  }

  const clearFilters = () => {
    setSearchQuery('')
    setActorTypeFilter('ALL')
    setActionFilter('ALL')
    setPage(1)
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Audit Logs</h1>
        <p className="mt-1 text-sm text-slate-500">
          Read-only record of all system events and user actions.
        </p>
      </div>

      {/* ── Main card ───────────────────────────────────────────────────────── */}
      <Card padding="none" className="overflow-hidden">

        {/* Card header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Events</h2>
            {(isLoading || hasFilters || logs.length > 0) && (
              <p className="mt-0.5 text-xs text-slate-400">
                {isLoading
                  ? 'Loading…'
                  : hasFilters
                  ? `${filtered.length} of ${logs.length} event${logs.length !== 1 ? 's' : ''}`
                  : `${logs.length} event${logs.length !== 1 ? 's' : ''} total`}
              </p>
            )}
          </div>
          {fetchError && !isLoading && (
            <Button variant="ghost" size="sm" onClick={() => void fetchData()}>
              Retry
            </Button>
          )}
        </div>

        {/* Search + filter toolbar */}
        {!isLoading && !fetchError && logs.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-6 py-3">
            {/* Search */}
            <div className="flex min-w-[160px] flex-1 items-center overflow-hidden rounded-lg border border-slate-200 bg-white transition-all duration-150 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
              <Search
                className="pointer-events-none ml-3 h-4 w-4 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1) }}
                placeholder="Search by actor ID or action..."
                aria-label="Search by actor ID or action"
                className="w-full bg-transparent py-2 pl-2 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
              />
            </div>

            {/* Actor type filter */}
            <select
              value={actorTypeFilter}
              onChange={(e) => { setActorTypeFilter(e.target.value); setPage(1) }}
              aria-label="Filter by actor type"
              className="rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-7 text-sm text-slate-700 transition-all duration-150 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="ALL">All Actors</option>
              <option value="ADMIN">Admin</option>
              <option value="VOTER">Voter</option>
            </select>

            {/* Action filter — derived from real data */}
            <select
              value={actionFilter}
              onChange={(e) => { setActionFilter(e.target.value); setPage(1) }}
              aria-label="Filter by action"
              className="rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-7 text-sm text-slate-700 transition-all duration-150 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="ALL">All Actions</option>
              {actionOptions.map((action) => (
                <option key={action} value={action}>
                  {formatAction(action)}
                </option>
              ))}
            </select>

            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Clear
              </Button>
            )}
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <Spinner size="md" />
          </div>
        )}

        {/* Fetch error */}
        {!isLoading && fetchError && (
          <div className="px-6 py-5">
            <ErrorBanner message={fetchError} onDismiss={() => setFetchError(null)} />
          </div>
        )}

        {/* Empty — no logs at all */}
        {!isLoading && !fetchError && logs.length === 0 && (
          <EmptyState
            icon={<ClipboardList className="h-10 w-10 text-slate-300" aria-hidden="true" />}
            title="No audit events yet"
            description="Events will appear here as users interact with the system."
          />
        )}

        {/* Empty — filters returned nothing */}
        {!isLoading && !fetchError && logs.length > 0 && displayed.length === 0 && (
          <EmptyState
            icon={<Search className="h-10 w-10 text-slate-300" aria-hidden="true" />}
            title="No matching events"
            description="Try a different search term or adjust the filters."
            action={
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        )}

        {/* Data table */}
        {!isLoading && !fetchError && displayed.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full table-fixed" aria-label="Audit log events">
              <colgroup>
                {/* Timestamp — fixed */}
                <col className="w-44" />
                {/* Actor Type — fixed */}
                <col className="w-20" />
                {/* Actor ID — flexible */}
                <col />
                {/* Action — fixed */}
                <col className="w-44" />
                {/* IP Address — fixed, hidden on mobile */}
                <col className="hidden w-32 sm:table-column" />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60">
                  <SortableHeader
                    label="Timestamp"
                    sortK="createdAt"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="pl-6 pr-3"
                  />
                  <th
                    scope="col"
                    className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500"
                  >
                    Actor
                  </th>
                  <SortableHeader
                    label="Actor ID"
                    sortK="actorId"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="px-3"
                  />
                  <SortableHeader
                    label="Action"
                    sortK="action"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="px-3"
                  />
                  <th
                    scope="col"
                    className="hidden px-3 py-3 pr-6 text-left text-xs font-medium uppercase tracking-wide text-slate-500 sm:table-cell"
                  >
                    IP Address
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {displayed.map((log) => (
                  <tr
                    key={log.logId}
                    className="transition-colors duration-150 hover:bg-slate-100"
                  >
                    {/* Timestamp */}
                    <td className="py-3.5 pl-6 pr-3 align-middle">
                      <span className="whitespace-nowrap text-xs tabular-nums text-slate-500">
                        {formatDateTime(log.createdAt)}
                      </span>
                    </td>

                    {/* Actor Type badge */}
                    <td className="px-3 py-3.5 align-middle">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[11px] font-medium',
                          ACTOR_BADGE[log.actorType] ?? 'bg-slate-100 text-slate-600',
                        )}
                      >
                        {log.actorType}
                      </span>
                    </td>

                    {/* Actor ID — truncated, monospace */}
                    <td className="overflow-hidden px-3 py-3.5 align-middle">
                      <span
                        className="block truncate font-mono text-xs text-slate-700"
                        title={log.actorId}
                      >
                        {log.actorId}
                      </span>
                    </td>

                    {/* Action badge */}
                    <td className="overflow-hidden px-3 py-3.5 align-middle">
                      <span
                        className={cn(
                          'inline-block max-w-full truncate rounded-full px-2 py-0.5 text-[11px] font-medium',
                          ACTION_CLS[log.action] ?? ACTION_DEFAULT_CLS,
                        )}
                        title={log.action}
                      >
                        {formatAction(log.action)}
                      </span>
                    </td>

                    {/* IP Address */}
                    <td className="hidden overflow-hidden px-3 py-3.5 pr-6 align-middle sm:table-cell">
                      <span
                        className="block truncate font-mono text-xs text-slate-500"
                        title={log.ipAddress ?? undefined}
                      >
                        {log.ipAddress ?? <span className="italic text-slate-300">—</span>}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!isLoading && !fetchError && totalPages > 1 && displayed.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-6 py-3 sm:flex-row">
            <p className="text-xs text-slate-400" aria-live="polite">
              Showing {(clampedPage - 1) * PAGE_SIZE + 1}–
              {Math.min(clampedPage * PAGE_SIZE, filtered.length)} of {filtered.length}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />}
                disabled={clampedPage === 1}
                onClick={() => setPage(clampedPage - 1)}
                aria-label="Previous page"
              >
                Previous
              </Button>
              <span className="min-w-[80px] text-center text-xs text-slate-500">
                Page {clampedPage} of {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={clampedPage === totalPages}
                onClick={() => setPage(clampedPage + 1)}
                aria-label="Next page"
              >
                Next
                <ChevronRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
