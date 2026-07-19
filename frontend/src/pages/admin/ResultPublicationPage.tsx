import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import {
  BarChart2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ChevronUp,
  Search,
  X,
} from 'lucide-react'
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Spinner,
} from '@/components/common'
import { cn } from '@/utils/cn'
import { electionService } from '@/api/services/electionService'
import type { ElectionItem, ElectionStatus } from '@/api/services/electionService'
import { resultService } from '@/api/services/resultService'
import type { ElectionResultData } from '@/api/services/resultService'

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_SIZE = 10

type SortKey = 'electionName' | 'status' | 'startTime' | 'endTime'

const STATUS_BADGE: Record<ElectionStatus, { label: string; cls: string }> = {
  DRAFT:     { label: 'Draft',     cls: 'bg-slate-100 text-slate-600' },
  ACTIVE:    { label: 'Active',    cls: 'bg-green-100 text-green-700' },
  CLOSED:    { label: 'Closed',    cls: 'bg-orange-100 text-orange-700' },
  PUBLISHED: { label: 'Published', cls: 'bg-indigo-100 text-indigo-700' },
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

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

// ── Types ─────────────────────────────────────────────────────────────────────

interface ResultsModalState {
  election: ElectionItem
  result: ElectionResultData | null
  isLoading: boolean
  error: string | null
}

// ── Results modal ─────────────────────────────────────────────────────────────

function ResultsModal({
  state,
  onClose,
  onRetry,
}: {
  state: ResultsModalState
  onClose: () => void
  onRetry: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    return () => {
      previous?.focus()
    }
  }, [])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus() }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  const { election, result, isLoading: modalLoading, error: modalError } = state
  const totalVotes = result?.results.reduce((sum, r) => sum + r.voteCount, 0) ?? 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="results-modal-title"
    >
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />

      <div
        ref={panelRef}
        className="relative flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl ring-1 ring-slate-200"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <BarChart2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="results-modal-title"
                className="truncate text-sm font-semibold text-slate-900"
                title={election.electionName}
              >
                {election.electionName}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">Election results</p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="ml-4 shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {/* Loading */}
          {modalLoading && (
            <div className="flex items-center justify-center py-16">
              <Spinner size="md" />
            </div>
          )}

          {/* Error */}
          {!modalLoading && modalError && (
            <div className="space-y-3 px-6 py-5">
              <ErrorBanner message={modalError} />
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Retry
              </Button>
            </div>
          )}

          {/* Results */}
          {!modalLoading && result && (
            <>
              {/* Published-at meta */}
              {result.publishedAt && (
                <div className="border-b border-slate-50 px-6 py-3 text-xs text-slate-500">
                  Published {formatDateTime(result.publishedAt)}
                </div>
              )}

              {result.results.length === 0 ? (
                <p className="px-6 py-10 text-center text-sm text-slate-400">
                  No results available.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full table-fixed" aria-label="Election results">
                    <colgroup>
                      <col className="w-12" />
                      <col />
                      <col className="hidden w-36 sm:table-column" />
                      <col className="hidden w-32 md:table-column" />
                      <col className="w-20" />
                    </colgroup>
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/60">
                        <th
                          scope="col"
                          className="py-2.5 pl-6 pr-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500"
                        >
                          #
                        </th>
                        <th
                          scope="col"
                          className="px-3 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-slate-500"
                        >
                          Candidate
                        </th>
                        <th
                          scope="col"
                          className="hidden px-3 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-slate-500 sm:table-cell"
                        >
                          Party
                        </th>
                        <th
                          scope="col"
                          className="hidden px-3 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-slate-500 md:table-cell"
                        >
                          Constituency
                        </th>
                        <th
                          scope="col"
                          className="px-3 py-2.5 pr-6 text-right text-xs font-medium uppercase tracking-wide text-slate-500"
                        >
                          Votes
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {result.results.map((entry) => {
                        const isWinner = entry.rank === 1 && totalVotes > 0
                        return (
                          <tr
                            key={entry.candidateId}
                            className={cn(
                              'transition-colors',
                              isWinner && 'bg-amber-50/40',
                            )}
                          >
                            <td className="py-3 pl-6 pr-3 align-middle">
                              <span
                                className={cn(
                                  'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold',
                                  isWinner
                                    ? 'bg-amber-100 text-amber-700'
                                    : 'bg-slate-100 text-slate-500',
                                )}
                              >
                                {entry.rank}
                              </span>
                            </td>
                            <td className="overflow-hidden px-3 py-3 align-middle">
                              <span
                                className="block truncate text-sm font-medium text-slate-900"
                                title={entry.candidateName}
                              >
                                {entry.candidateName}
                              </span>
                            </td>
                            <td className="hidden overflow-hidden px-3 py-3 align-middle sm:table-cell">
                              <span
                                className="block truncate text-sm text-slate-600"
                                title={entry.partyName}
                              >
                                {entry.partyName}
                              </span>
                            </td>
                            <td className="hidden overflow-hidden px-3 py-3 align-middle md:table-cell">
                              <span
                                className="block truncate text-sm text-slate-600"
                                title={entry.constituencyName}
                              >
                                {entry.constituencyName}
                              </span>
                            </td>
                            <td className="px-3 py-3 pr-6 text-right align-middle">
                              <span className="text-sm font-semibold text-slate-900">
                                {entry.voteCount.toLocaleString()}
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>

                  {/* Footer summary */}
                  <div className="flex items-center justify-between border-t border-slate-50 px-6 py-3">
                    <p className="text-xs text-slate-400">
                      {result.results.length} candidate
                      {result.results.length !== 1 ? 's' : ''}
                    </p>
                    <p className="text-xs text-slate-500">
                      {totalVotes === 0 ? (
                        <span className="italic text-slate-400">No votes were cast</span>
                      ) : (
                        <>
                          Total votes:{' '}
                          <span className="font-medium text-slate-700">
                            {totalVotes.toLocaleString()}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-slate-100 px-6 py-3 text-right">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  )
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

export default function ResultPublicationPage() {
  const [elections, setElections] = useState<ElectionItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)

  // ── Filter / sort / page ───────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [sortKey, setSortKey] = useState<SortKey>('startTime')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)

  // ── Publish confirmation ────────────────────────────────────────────────────
  const [confirmTarget, setConfirmTarget] = useState<ElectionItem | null>(null)
  const [isPublishing, setIsPublishing] = useState(false)

  // ── Results modal ──────────────────────────────────────────────────────────
  const [resultsModal, setResultsModal] = useState<ResultsModalState | null>(null)

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setIsLoading(true)
    setFetchError(null)
    try {
      const res = await electionService.getAll()
      if (res.success) {
        setElections(res.data ?? [])
      } else {
        setFetchError(res.message ?? 'Failed to load elections')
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

  // ── Open results modal ─────────────────────────────────────────────────────
  const openResultsModal = useCallback(async (election: ElectionItem) => {
    setResultsModal({ election, result: null, isLoading: true, error: null })
    try {
      const res = await resultService.getResults(election.electionId)
      if (res.success && res.data) {
        setResultsModal((prev) =>
          prev ? { ...prev, result: res.data!, isLoading: false } : null,
        )
      } else {
        setResultsModal((prev) =>
          prev
            ? { ...prev, isLoading: false, error: res.message ?? 'Failed to load results' }
            : null,
        )
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      setResultsModal((prev) =>
        prev
          ? {
              ...prev,
              isLoading: false,
              error: axiosErr.response?.data?.message ?? 'Failed to load results',
            }
          : null,
      )
    }
  }, [])

  // ── Publish results ────────────────────────────────────────────────────────
  const handlePublish = async () => {
    if (!confirmTarget) return
    setIsPublishing(true)
    try {
      const res = await resultService.publish(confirmTarget.electionId)
      if (res.success) {
        toast.success(`Results published for "${confirmTarget.electionName}"`)
        setConfirmTarget(null)
        void fetchData()
      } else {
        toast.error(res.message ?? 'Failed to publish results')
        setConfirmTarget(null)
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      toast.error(
        axiosErr.response?.data?.message ?? 'Failed to publish results. Please try again.',
      )
      setConfirmTarget(null)
    } finally {
      setIsPublishing(false)
    }
  }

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
        case 'status':
          cmp = a.status.localeCompare(b.status)
          break
        case 'startTime':
          cmp = a.startTime.localeCompare(b.startTime)
          break
        case 'endTime':
          cmp = a.endTime.localeCompare(b.endTime)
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
    setStatusFilter('ALL')
    setPage(1)
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      {/* ── Results modal ─────────────────────────────────────────────────── */}
      {resultsModal && (
        <ResultsModal
          state={resultsModal}
          onClose={() => setResultsModal(null)}
          onRetry={() => void openResultsModal(resultsModal.election)}
        />
      )}

      {/* ── Publish confirmation ───────────────────────────────────────────── */}
      <ConfirmDialog
        open={confirmTarget !== null}
        title="Publish Results"
        description={
          confirmTarget
            ? `Results for "${confirmTarget.electionName}" will be permanently published. This action cannot be undone.`
            : ''
        }
        confirmLabel="Publish"
        cancelLabel="Cancel"
        variant="danger"
        loading={isPublishing}
        onConfirm={() => void handlePublish()}
        onCancel={() => !isPublishing && setConfirmTarget(null)}
      />

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Publish Results</h1>
        <p className="mt-1 text-sm text-slate-500">
          Publish results for closed elections and view published results.
        </p>
      </div>

      {/* ── Main card ───────────────────────────────────────────────────────── */}
      <Card padding="none" className="overflow-hidden">

        {/* Card header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Elections</h2>
            {(isLoading || hasFilters || elections.length > 0) && (
              <p className="mt-0.5 text-xs text-slate-400">
                {isLoading
                  ? 'Loading…'
                  : hasFilters
                  ? `${filtered.length} of ${elections.length} election${elections.length !== 1 ? 's' : ''}`
                  : `${elections.length} election${elections.length !== 1 ? 's' : ''} total`}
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
        {!isLoading && !fetchError && elections.length > 0 && (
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
                placeholder="Search elections..."
                aria-label="Search elections by name"
                className="w-full bg-transparent py-2 pl-2 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
              />
            </div>

            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
              aria-label="Filter by status"
              className="rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-7 text-sm text-slate-700 transition-all duration-150 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="ALL">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="ACTIVE">Active</option>
              <option value="CLOSED">Closed</option>
              <option value="PUBLISHED">Published</option>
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

        {/* Empty — no elections */}
        {!isLoading && !fetchError && elections.length === 0 && (
          <EmptyState
            icon={<BarChart2 className="h-10 w-10 text-slate-300" aria-hidden="true" />}
            title="No elections yet"
            description="Elections will appear here once they are created."
          />
        )}

        {/* Empty — filters returned nothing */}
        {!isLoading && !fetchError && elections.length > 0 && displayed.length === 0 && (
          <EmptyState
            icon={<Search className="h-10 w-10 text-slate-300" aria-hidden="true" />}
            title="No matching elections"
            description="Try a different name or adjust the status filter."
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
            <table className="w-full table-fixed" aria-label="Elections">
              <colgroup>
                {/* Election Name — flexible */}
                <col />
                {/* Status — fixed */}
                <col className="w-28" />
                {/* Start — fixed, hidden on mobile */}
                <col className="hidden w-32 sm:table-column" />
                {/* End — fixed, hidden on tablet */}
                <col className="hidden w-32 md:table-column" />
                {/* Action — fixed */}
                <col className="w-36" />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60">
                  <SortableHeader
                    label="Election"
                    sortK="electionName"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="pl-6 pr-3"
                  />
                  <SortableHeader
                    label="Status"
                    sortK="status"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="px-3"
                  />
                  <SortableHeader
                    label="Start"
                    sortK="startTime"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="hidden px-3 sm:table-cell"
                  />
                  <SortableHeader
                    label="End"
                    sortK="endTime"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="hidden px-3 md:table-cell"
                  />
                  <th
                    scope="col"
                    className="px-3 py-3 pr-6 text-left text-xs font-medium uppercase tracking-wide text-slate-500"
                  >
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {displayed.map((election) => {
                  const badge = STATUS_BADGE[election.status]
                  return (
                    <tr
                      key={election.electionId}
                      className="transition-colors duration-150 hover:bg-slate-100"
                    >
                      {/* Election Name */}
                      <td className="overflow-hidden py-3.5 pl-6 pr-3 align-middle">
                        <span
                          className="block truncate text-sm font-medium text-slate-900"
                          title={election.electionName}
                        >
                          {election.electionName}
                        </span>
                      </td>

                      {/* Status badge */}
                      <td className="px-3 py-3.5 align-middle">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[11px] font-medium',
                            badge.cls,
                          )}
                        >
                          {badge.label}
                        </span>
                      </td>

                      {/* Start */}
                      <td className="hidden px-3 py-3.5 align-middle text-sm text-slate-500 sm:table-cell">
                        {formatDate(election.startTime)}
                      </td>

                      {/* End */}
                      <td className="hidden px-3 py-3.5 align-middle text-sm text-slate-500 md:table-cell">
                        {formatDate(election.endTime)}
                      </td>

                      {/* Action */}
                      <td className="px-3 py-3 pr-6 align-middle">
                        {election.status === 'CLOSED' && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => setConfirmTarget(election)}
                          >
                            Publish
                          </Button>
                        )}
                        {election.status === 'PUBLISHED' && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => void openResultsModal(election)}
                          >
                            View Results
                          </Button>
                        )}
                        {(election.status === 'DRAFT' || election.status === 'ACTIVE') && (
                          <span className="text-sm text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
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
