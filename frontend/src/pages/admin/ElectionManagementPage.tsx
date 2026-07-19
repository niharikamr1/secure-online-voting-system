import { useCallback, useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import {
  CalendarPlus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ChevronUp,
  Play,
  Search,
  Square,
  Vote,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Spinner,
} from '@/components/common'
import type { BadgeProps } from '@/components/common'
import { cn } from '@/utils/cn'
import { electionService } from '@/api/services/electionService'
import type { ElectionItem, ElectionStatus } from '@/api/services/electionService'

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_SIZE = 10

const STATUS_BADGE: Record<ElectionStatus, BadgeProps['variant']> = {
  ACTIVE: 'success',
  DRAFT: 'warning',
  CLOSED: 'danger',
  PUBLISHED: 'info',
}

const STATUS_LABEL: Record<ElectionStatus, string> = {
  DRAFT: 'Draft',
  ACTIVE: 'Active',
  CLOSED: 'Closed',
  PUBLISHED: 'Published',
}

const STATUS_FILTER_OPTIONS: { value: ElectionStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Status' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'PUBLISHED', label: 'Published' },
]

type SortKey = 'electionName' | 'startTime' | 'endTime' | 'status' | 'createdAt'

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDateTime(iso: string): string {
  const d = new Date(iso)
  const datePart = d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
  const timePart = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
  return `${datePart} • ${timePart}`
}

// ── Form schema ───────────────────────────────────────────────────────────────

const electionSchema = z
  .object({
    electionName: z
      .string()
      .min(1, 'Election name is required')
      .max(255, 'Election name must be at most 255 characters')
      .regex(
        /^[A-Za-z0-9 '\-]+$/,
        "Only letters, numbers, spaces, apostrophes, and hyphens are allowed",
      ),
    startDate: z.string().min(1, 'Start date is required'),
    startTime: z.string().min(1, 'Start time is required'),
    endDate: z.string().min(1, 'End date is required'),
    endTime: z.string().min(1, 'End time is required'),
  })
  .refine(
    (d) => {
      if (!d.startDate || !d.startTime || !d.endDate || !d.endTime) return true
      return new Date(`${d.startDate}T${d.startTime}`) < new Date(`${d.endDate}T${d.endTime}`)
    },
    { message: 'End must be after start', path: ['endDate'] },
  )

type ElectionFormData = z.infer<typeof electionSchema>

// ── Shared styles ─────────────────────────────────────────────────────────────

const inputClass =
  'w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 ' +
  'placeholder-slate-400 transition-all duration-150 ' +
  'focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20'

const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700'
const fieldErrorClass = 'mt-1.5 text-xs text-red-600'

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

// ── Create Election Form ──────────────────────────────────────────────────────

interface CreateFormProps {
  onSuccess: () => Promise<void>
  onCancel: () => void
}

function CreateElectionForm({ onSuccess, onCancel }: CreateFormProps) {
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ElectionFormData>({
    resolver: zodResolver(electionSchema),
    mode: 'onSubmit',
    reValidateMode: 'onBlur',
  })

  const onSubmit = async (data: ElectionFormData) => {
    setFormError(null)
    try {
      const res = await electionService.create({
        electionName: data.electionName,
        startTime: `${data.startDate}T${data.startTime}:00`,
        endTime: `${data.endDate}T${data.endTime}:00`,
      })
      if (res.success) {
        toast.success('Election created successfully')
        reset()
        await onSuccess()
      } else {
        setFormError(res.message ?? 'Failed to create election')
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      setFormError(
        axiosErr.response?.data?.message ?? 'Failed to create election. Please try again.',
      )
    }
  }

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="border-b border-slate-100 bg-slate-50/60 px-6 py-4">
        <h2 className="text-sm font-semibold text-slate-900">Create New Election</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          New elections start in Draft status. Open them when ready to accept votes.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="px-6 py-5">
        {formError && (
          <div className="mb-5">
            <ErrorBanner message={formError} onDismiss={() => setFormError(null)} />
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-3">
          {/* Election Name — spans full width */}
          <div className="sm:col-span-3">
            <label htmlFor="electionName" className={labelClass}>
              Election Name
            </label>
            <input
              id="electionName"
              type="text"
              placeholder="e.g. General Elections 2026"
              {...register('electionName')}
              className={inputClass}
            />
            {errors.electionName && (
              <p className={fieldErrorClass} role="alert">
                {errors.electionName.message}
              </p>
            )}
          </div>

          {/* Start group */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Start</p>
            <div>
              <label htmlFor="startDate" className={labelClass}>
                Date
              </label>
              <input
                id="startDate"
                type="date"
                {...register('startDate')}
                className={inputClass}
              />
              {errors.startDate && (
                <p className={fieldErrorClass} role="alert">
                  {errors.startDate.message}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="startTime" className={labelClass}>
                Time
              </label>
              <input
                id="startTime"
                type="time"
                {...register('startTime')}
                className={inputClass}
              />
              {errors.startTime && (
                <p className={fieldErrorClass} role="alert">
                  {errors.startTime.message}
                </p>
              )}
            </div>
          </div>

          {/* End group */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">End</p>
            <div>
              <label htmlFor="endDate" className={labelClass}>
                Date
              </label>
              <input
                id="endDate"
                type="date"
                {...register('endDate')}
                className={inputClass}
              />
              {errors.endDate && (
                <p className={fieldErrorClass} role="alert">
                  {errors.endDate.message}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="endTime" className={labelClass}>
                Time
              </label>
              <input
                id="endTime"
                type="time"
                {...register('endTime')}
                className={inputClass}
              />
              {errors.endTime && (
                <p className={fieldErrorClass} role="alert">
                  {errors.endTime.message}
                </p>
              )}
            </div>
          </div>

          {/* Form actions */}
          <div className="flex items-end gap-3">
            <Button
              type="button"
              variant="secondary"
              size="md"
              className="flex-1"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={isSubmitting}
              className="flex-1"
            >
              Create
            </Button>
          </div>
        </div>
      </form>
    </Card>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function ElectionManagementPage() {
  const [elections, setElections] = useState<ElectionItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [confirmAction, setConfirmAction] = useState<{
    type: 'open' | 'close'
    election: ElectionItem
  } | null>(null)
  const [isActioning, setIsActioning] = useState(false)

  // ── Filter / sort / page ───────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<ElectionStatus | 'ALL'>('ALL')
  const [sortKey, setSortKey] = useState<SortKey>('createdAt')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchElections = useCallback(async () => {
    setIsLoading(true)
    setFetchError(null)
    try {
      const res = await electionService.getAll()
      if (res.success && res.data) {
        setElections(res.data)
      } else {
        setFetchError(res.message ?? 'Failed to load elections')
      }
    } catch {
      setFetchError('Failed to load elections. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchElections()
  }, [fetchElections])

  // ── Derived: filtered → sorted → paginated ─────────────────────────────────
  const filtered = useMemo(() => {
    let result = [...elections]

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      result = result.filter((e) => e.electionName.toLowerCase().includes(q))
    }

    if (statusFilter !== 'ALL') {
      result = result.filter((e) => e.status === statusFilter)
    }

    result.sort((a, b) => {
      let cmp = 0
      switch (sortKey) {
        case 'electionName':
          cmp = a.electionName.localeCompare(b.electionName)
          break
        case 'startTime':
          cmp = new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
          break
        case 'endTime':
          cmp = new Date(a.endTime).getTime() - new Date(b.endTime).getTime()
          break
        case 'status':
          cmp = a.status.localeCompare(b.status)
          break
        case 'createdAt':
          cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          break
      }
      return sortDir === 'asc' ? cmp : -cmp
    })

    return result
  }, [elections, searchQuery, statusFilter, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const clampedPage = Math.min(page, totalPages)
  const displayed = filtered.slice((clampedPage - 1) * PAGE_SIZE, clampedPage * PAGE_SIZE)
  const hasFilters = searchQuery.trim() !== '' || statusFilter !== 'ALL'

  // ── Sort handler ───────────────────────────────────────────────────────────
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
    setStatusFilter('ALL')
    setPage(1)
  }

  // ── Form success ───────────────────────────────────────────────────────────
  const handleFormSuccess = useCallback(async () => {
    setShowForm(false)
    await fetchElections()
  }, [fetchElections])

  // ── Open / close election ──────────────────────────────────────────────────
  const handleConfirmAction = async () => {
    if (!confirmAction) return
    setIsActioning(true)
    try {
      const { type, election } = confirmAction
      const res =
        type === 'open'
          ? await electionService.open(election.electionId)
          : await electionService.close(election.electionId)
      if (res.success) {
        toast.success(
          type === 'open' ? 'Election opened successfully' : 'Election closed successfully',
        )
        setConfirmAction(null)
        await fetchElections()
      } else {
        toast.error(res.message ?? 'Action failed')
        setConfirmAction(null)
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      toast.error(axiosErr.response?.data?.message ?? 'Action failed. Please try again.')
      setConfirmAction(null)
    } finally {
      setIsActioning(false)
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Election Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create elections and manage their lifecycle: Draft → Active → Closed
          </p>
        </div>
        {!showForm && (
          <Button
            variant="primary"
            size="md"
            leftIcon={<CalendarPlus className="h-4 w-4" aria-hidden="true" />}
            onClick={() => setShowForm(true)}
          >
            New Election
          </Button>
        )}
      </div>

      {/* ── Create form ──────────────────────────────────────────────────────── */}
      {showForm && (
        <CreateElectionForm
          onSuccess={handleFormSuccess}
          onCancel={() => setShowForm(false)}
        />
      )}

      {/* ── Elections table card ─────────────────────────────────────────────── */}
      <Card padding="none" className="overflow-hidden">

        {/* Card header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Elections</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {isLoading
                ? 'Loading…'
                : hasFilters
                ? `${filtered.length} of ${elections.length} election${elections.length !== 1 ? 's' : ''}`
                : `${elections.length} election${elections.length !== 1 ? 's' : ''} total`}
            </p>
          </div>
          {fetchError && !isLoading && (
            <Button variant="ghost" size="sm" onClick={() => void fetchElections()}>
              Retry
            </Button>
          )}
        </div>

        {/* Search + filter toolbar */}
        {!isLoading && !fetchError && elections.length > 0 && (
          <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setPage(1)
                }}
                placeholder="Search by election name..."
                aria-label="Search elections by name"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 transition-all duration-150 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as ElectionStatus | 'ALL')
                setPage(1)
              }}
              aria-label="Filter by status"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 transition-all duration-150 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {STATUS_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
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

        {/* Loading state */}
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

        {/* Empty — no elections in backend */}
        {!isLoading && !fetchError && elections.length === 0 && (
          <EmptyState
            icon={<Vote className="h-10 w-10 text-slate-300" aria-hidden="true" />}
            title="No elections yet"
            description="Get started by creating your first election."
            action={
              !showForm ? (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<CalendarPlus className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => setShowForm(true)}
                >
                  New Election
                </Button>
              ) : undefined
            }
          />
        )}

        {/* Empty — active filters returned no results */}
        {!isLoading && !fetchError && elections.length > 0 && displayed.length === 0 && (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <p className="text-sm font-medium text-slate-700">No elections match your search</p>
            <p className="mt-1 text-xs text-slate-400">
              Try adjusting your filters or search term.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 rounded"
            >
              Clear filters
            </button>
          </div>
        )}

        {/* Data table */}
        {!isLoading && !fetchError && displayed.length > 0 && (
          <div className="overflow-x-auto">
            <table className="min-w-full" aria-label="Elections">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60">
                  <SortableHeader
                    label="Election Name"
                    sortK="electionName"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="pl-6 pr-4"
                  />
                  <SortableHeader
                    label="Status"
                    sortK="status"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="px-4"
                  />
                  <SortableHeader
                    label="Start"
                    sortK="startTime"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="px-4"
                  />
                  <SortableHeader
                    label="End"
                    sortK="endTime"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="px-4"
                  />
                  <SortableHeader
                    label="Created"
                    sortK="createdAt"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="px-4"
                  />
                  <th
                    scope="col"
                    className="py-3 pl-4 pr-6 text-left text-xs font-medium uppercase tracking-wide text-slate-500"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {displayed.map((election) => (
                  <tr
                    key={election.electionId}
                    className="transition-colors duration-150 hover:bg-slate-50/80"
                  >
                    <td className="py-3.5 pl-6 pr-4 align-middle">
                      <span className="text-sm font-medium text-slate-900">
                        {election.electionName}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-middle">
                      <Badge variant={STATUS_BADGE[election.status]}>
                        {STATUS_LABEL[election.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 align-middle text-sm text-slate-500">
                      {formatDateTime(election.startTime)}
                    </td>
                    <td className="px-4 py-3.5 align-middle text-sm text-slate-500">
                      {formatDateTime(election.endTime)}
                    </td>
                    <td className="px-4 py-3.5 align-middle text-sm text-slate-500">
                      {formatDateTime(election.createdAt)}
                    </td>
                    <td className="py-3.5 pl-4 pr-6 align-middle">
                      {election.status === 'DRAFT' && (
                        <Button
                          variant="primary"
                          size="sm"
                          leftIcon={<Play className="h-3 w-3" aria-hidden="true" />}
                          onClick={() => setConfirmAction({ type: 'open', election })}
                          aria-label={`Open election: ${election.electionName}`}
                        >
                          Open
                        </Button>
                      )}
                      {election.status === 'ACTIVE' && (
                        <Button
                          variant="danger"
                          size="sm"
                          leftIcon={<Square className="h-3 w-3" aria-hidden="true" />}
                          onClick={() => setConfirmAction({ type: 'close', election })}
                          aria-label={`Close election: ${election.electionName}`}
                        >
                          Close
                        </Button>
                      )}
                      {(election.status === 'CLOSED' || election.status === 'PUBLISHED') && (
                        <span className="text-xs text-slate-400" aria-label="No actions available">
                          —
                        </span>
                      )}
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

      {/* ── Confirm dialog ───────────────────────────────────────────────────── */}
      <ConfirmDialog
        open={confirmAction !== null}
        variant={confirmAction?.type === 'close' ? 'danger' : 'primary'}
        title={
          confirmAction?.type === 'open'
            ? `Open "${confirmAction.election.electionName}"?`
            : `Close "${confirmAction?.election.electionName}"?`
        }
        description={
          confirmAction?.type === 'open'
            ? 'This will activate the election and allow registered voters to participate. This action cannot be undone.'
            : 'This will stop all voting activity. Once closed, the election cannot be re-opened.'
        }
        confirmLabel={confirmAction?.type === 'open' ? 'Open Election' : 'Close Election'}
        loading={isActioning}
        onConfirm={() => void handleConfirmAction()}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  )
}
