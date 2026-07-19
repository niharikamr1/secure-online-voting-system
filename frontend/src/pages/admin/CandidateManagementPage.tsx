import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ChevronUp,
  Plus,
  Search,
  Trash2,
  Users,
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
import { candidateService } from '@/api/services/candidateService'
import type { CandidateItem } from '@/api/services/candidateService'
import { electionService } from '@/api/services/electionService'
import type { ElectionItem, ElectionStatus } from '@/api/services/electionService'
import { constituencyService } from '@/api/services/constituencyService'
import type { ConstituencyItem } from '@/api/services/constituencyService'

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_SIZE = 10

type SortKey = 'candidateName' | 'partyName' | 'electionName' | 'constituencyName' | 'createdAt'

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

// ── Form schema ───────────────────────────────────────────────────────────────

const candidateSchema = z.object({
  candidateName: z
    .string()
    .min(1, 'Candidate name is required')
    .max(255, 'Must be at most 255 characters')
    .regex(/^[A-Za-z '\-]+$/, 'Only letters, spaces, hyphens, and apostrophes are allowed'),
  partyName: z
    .string()
    .min(1, 'Party name is required')
    .max(255, 'Must be at most 255 characters')
    .regex(/^[A-Za-z '\-]+$/, 'Only letters, spaces, hyphens, and apostrophes are allowed'),
  electionId: z.coerce.number().min(1, 'Please select an election'),
  constituencyId: z.coerce.number().min(1, 'Please select a constituency'),
})

type CandidateFormData = z.infer<typeof candidateSchema>

// ── Shared styles ─────────────────────────────────────────────────────────────

const inputClass =
  'w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 ' +
  'placeholder-slate-400 transition-all duration-150 ' +
  'focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20'

const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700'
const fieldErrorClass = 'mt-1.5 text-xs text-red-600'

// ── Candidate detail modal ────────────────────────────────────────────────────

function CandidateDetailModal({
  candidate,
  onClose,
}: {
  candidate: CandidateItem
  onClose: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // Save focused element on open; restore it on close
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    return () => {
      previous?.focus()
    }
  }, [])

  // Escape to close + Tab focus trap within the panel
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

  const badge = STATUS_BADGE[candidate.electionStatus]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="candidate-detail-title"
    >
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />

      <div ref={panelRef} className="relative w-full max-w-md rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Users className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="candidate-detail-title"
                className="text-sm font-semibold text-slate-900"
              >
                {candidate.candidateName}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">Candidate details</p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Fields */}
        <dl className="divide-y divide-slate-50 px-6 py-2">
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs font-medium text-slate-500">Candidate Name</dt>
            <dd className="text-sm font-medium text-slate-900">{candidate.candidateName}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs font-medium text-slate-500">Party</dt>
            <dd className="text-sm text-slate-700">{candidate.partyName}</dd>
          </div>
          <div className="flex items-start justify-between py-3">
            <dt className="text-xs font-medium text-slate-500">Election</dt>
            <dd className="flex flex-col items-end gap-1">
              <span className="text-sm text-slate-700">{candidate.electionName}</span>
              <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-medium', badge.cls)}>
                {badge.label}
              </span>
            </dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs font-medium text-slate-500">Constituency</dt>
            <dd className="text-sm text-slate-700">{candidate.constituencyName}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs font-medium text-slate-500">Created</dt>
            <dd className="text-sm text-slate-700">{formatDate(candidate.createdAt)}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs font-medium text-slate-500">Votes Received</dt>
            <dd className="text-xs italic text-slate-400">Coming soon</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs font-medium text-slate-500">Rank</dt>
            <dd className="text-xs italic text-slate-400">Coming soon</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs font-medium text-slate-500">Result</dt>
            <dd className="text-xs italic text-slate-400">Coming soon</dd>
          </div>
        </dl>

        {/* Footer */}
        <div className="border-t border-slate-100 px-6 py-3 text-right">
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

// ── Create candidate form ─────────────────────────────────────────────────────

interface CreateFormProps {
  elections: ElectionItem[]
  constituencies: ConstituencyItem[]
  onSuccess: () => void
  onCancel: () => void
}

function CreateCandidateForm({ elections, constituencies, onSuccess, onCancel }: CreateFormProps) {
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CandidateFormData>({
    resolver: zodResolver(candidateSchema),
    mode: 'onSubmit',
    reValidateMode: 'onBlur',
  })

  const onSubmit = async (data: CandidateFormData) => {
    setFormError(null)
    try {
      const res = await candidateService.create({
        candidateName: data.candidateName.trim(),
        partyName: data.partyName.trim(),
        electionId: data.electionId,
        constituencyId: data.constituencyId,
      })
      if (res.success) {
        toast.success('Candidate added successfully')
        reset()
        onSuccess()
      } else {
        setFormError(res.message ?? 'Failed to add candidate')
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      setFormError(
        axiosErr.response?.data?.message ?? 'Failed to add candidate. Please try again.',
      )
    }
  }

  // PUBLISHED elections are rejected by the backend — exclude them from the dropdown
  const availableElections = elections.filter((e) => e.status !== 'PUBLISHED')

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="border-b border-slate-100 bg-slate-50/60 px-6 py-4">
        <h2 className="text-sm font-semibold text-slate-900">Add New Candidate</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          A candidate must be unique within their constituency for a given election.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="px-6 py-5">
        {formError && (
          <div className="mb-5">
            <ErrorBanner message={formError} onDismiss={() => setFormError(null)} />
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-4">
          {/* Candidate Name */}
          <div className="sm:col-span-2">
            <label htmlFor="candidateName" className={labelClass}>
              Candidate Name
            </label>
            <input
              id="candidateName"
              type="text"
              placeholder="e.g. Rajesh Kumar"
              {...register('candidateName')}
              className={inputClass}
            />
            {errors.candidateName && (
              <p className={fieldErrorClass} role="alert">
                {errors.candidateName.message}
              </p>
            )}
          </div>

          {/* Party Name */}
          <div className="sm:col-span-2">
            <label htmlFor="partyName" className={labelClass}>
              Party Name
            </label>
            <input
              id="partyName"
              type="text"
              placeholder="e.g. Bharatiya Janata Party"
              {...register('partyName')}
              className={inputClass}
            />
            {errors.partyName && (
              <p className={fieldErrorClass} role="alert">
                {errors.partyName.message}
              </p>
            )}
          </div>

          {/* Election */}
          <div className="sm:col-span-2">
            <label htmlFor="electionId" className={labelClass}>
              Election
            </label>
            <select id="electionId" {...register('electionId')} className={inputClass}>
              <option value="">Select Election</option>
              {availableElections.map((e) => (
                <option key={e.electionId} value={e.electionId}>
                  {e.electionName}
                </option>
              ))}
            </select>
            {errors.electionId && (
              <p className={fieldErrorClass} role="alert">
                {errors.electionId.message}
              </p>
            )}
          </div>

          {/* Constituency */}
          <div className="sm:col-span-2">
            <label htmlFor="constituencyId" className={labelClass}>
              Constituency
            </label>
            <select id="constituencyId" {...register('constituencyId')} className={inputClass}>
              <option value="">Select Constituency</option>
              {constituencies.map((c) => (
                <option key={c.constituencyId} value={c.constituencyId}>
                  {c.constituencyName} ({c.state})
                </option>
              ))}
            </select>
            {errors.constituencyId && (
              <p className={fieldErrorClass} role="alert">
                {errors.constituencyId.message}
              </p>
            )}
          </div>

          {/* Buttons */}
          <div className="flex items-end gap-3 sm:col-span-4">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={isSubmitting}
              disabled={isSubmitting}
            >
              Add Candidate
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isSubmitting}
              onClick={() => {
                reset()
                onCancel()
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      </form>
    </Card>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function CandidateManagementPage() {
  const [candidates, setCandidates] = useState<CandidateItem[]>([])
  const [elections, setElections] = useState<ElectionItem[]>([])
  const [constituencies, setConstituencies] = useState<ConstituencyItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [detailItem, setDetailItem] = useState<CandidateItem | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)

  // ── Filter / sort / page ───────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('')
  const [electionFilter, setElectionFilter] = useState('ALL')
  const [constituencyFilter, setConstituencyFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [sortKey, setSortKey] = useState<SortKey>('createdAt')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setIsLoading(true)
    setFetchError(null)
    try {
      const [candidatesRes, electionsRes, constituenciesRes] = await Promise.all([
        candidateService.getAll(),
        electionService.getAll(),
        constituencyService.getAll(),
      ])
      if (candidatesRes.success) {
        setCandidates(candidatesRes.data ?? [])
      } else {
        setFetchError(candidatesRes.message ?? 'Failed to load candidates')
      }
      if (electionsRes.success) setElections(electionsRes.data ?? [])
      if (constituenciesRes.success) setConstituencies(constituenciesRes.data ?? [])
    } catch {
      setFetchError('Failed to load data. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchData()
  }, [fetchData])

  // ── Derived filter options (from actual data, not full lists) ──────────────
  const electionOptions = useMemo(
    () =>
      [...new Map(candidates.map((c) => [c.electionId, c.electionName])).entries()].sort((a, b) =>
        a[1].localeCompare(b[1]),
      ),
    [candidates],
  )

  const constituencyOptions = useMemo(
    () =>
      [
        ...new Map(candidates.map((c) => [c.constituencyId, c.constituencyName])).entries(),
      ].sort((a, b) => a[1].localeCompare(b[1])),
    [candidates],
  )

  // ── Derived: filtered → sorted → paginated ─────────────────────────────────
  const filtered = useMemo(() => {
    let result = [...candidates]

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      result = result.filter((c) => c.candidateName.toLowerCase().includes(q))
    }

    if (electionFilter !== 'ALL') {
      result = result.filter((c) => String(c.electionId) === electionFilter)
    }

    if (constituencyFilter !== 'ALL') {
      result = result.filter((c) => String(c.constituencyId) === constituencyFilter)
    }

    if (statusFilter !== 'ALL') {
      result = result.filter((c) => c.electionStatus === statusFilter)
    }

    result.sort((a, b) => {
      let cmp = 0
      switch (sortKey) {
        case 'candidateName':
          cmp = a.candidateName.localeCompare(b.candidateName)
          break
        case 'partyName':
          cmp = a.partyName.localeCompare(b.partyName)
          break
        case 'electionName':
          cmp = a.electionName.localeCompare(b.electionName)
          break
        case 'constituencyName':
          cmp = a.constituencyName.localeCompare(b.constituencyName)
          break
        case 'createdAt':
          cmp = a.createdAt.localeCompare(b.createdAt)
          break
      }
      return sortDir === 'asc' ? cmp : -cmp
    })

    return result
  }, [candidates, searchQuery, electionFilter, constituencyFilter, statusFilter, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const clampedPage = Math.min(page, totalPages)
  const displayed = filtered.slice((clampedPage - 1) * PAGE_SIZE, clampedPage * PAGE_SIZE)
  const hasFilters =
    searchQuery.trim() !== '' ||
    electionFilter !== 'ALL' ||
    constituencyFilter !== 'ALL' ||
    statusFilter !== 'ALL'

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

  const handleDeleteConfirm = async () => {
    if (confirmDeleteId === null) return
    setDeletingId(confirmDeleteId)
    setConfirmDeleteId(null)
    try {
      const res = await candidateService.deleteCandidate(confirmDeleteId)
      if (res.success) {
        toast.success('Candidate deleted')
        void fetchData()
      } else {
        toast.error(res.message ?? 'Failed to delete candidate')
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      toast.error(axiosErr.response?.data?.message ?? 'Failed to delete candidate')
    } finally {
      setDeletingId(null)
    }
  }

  const clearFilters = () => {
    setSearchQuery('')
    setElectionFilter('ALL')
    setConstituencyFilter('ALL')
    setStatusFilter('ALL')
    setPage(1)
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      {detailItem && (
        <CandidateDetailModal
          candidate={detailItem}
          onClose={() => setDetailItem(null)}
        />
      )}

      <ConfirmDialog
        open={confirmDeleteId !== null}
        variant="danger"
        title="Delete Candidate"
        description={`Are you sure you want to delete this candidate? This cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        loading={deletingId !== null}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setConfirmDeleteId(null)}
      />

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Candidate Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Add and manage election candidates across constituencies.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          onClick={() => setShowForm((v) => !v)}
          aria-expanded={showForm}
        >
          {showForm ? 'Hide Form' : 'New Candidate'}
        </Button>
      </div>

      {/* ── Create form ─────────────────────────────────────────────────────── */}
      {showForm && (
        <CreateCandidateForm
          elections={elections}
          constituencies={constituencies}
          onSuccess={() => {
            void fetchData()
            setShowForm(false)
          }}
          onCancel={() => setShowForm(false)}
        />
      )}

      {/* ── Main card ───────────────────────────────────────────────────────── */}
      <Card padding="none" className="overflow-hidden">

        {/* Card header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Candidates</h2>
            {(isLoading || hasFilters || candidates.length > 0) && (
              <p className="mt-0.5 text-xs text-slate-400">
                {isLoading
                  ? 'Loading…'
                  : hasFilters
                  ? `${filtered.length} of ${candidates.length} candidate${candidates.length !== 1 ? 's' : ''}`
                  : `${candidates.length} candidate${candidates.length !== 1 ? 's' : ''} total`}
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
        {!isLoading && !fetchError && candidates.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-6 py-3">
            {/* Search — grows to fill available space */}
            <div className="flex min-w-[160px] flex-1 items-center overflow-hidden rounded-lg border border-slate-200 bg-white transition-all duration-150 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
              <Search
                className="pointer-events-none ml-3 h-4 w-4 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1) }}
                placeholder="Search candidates..."
                aria-label="Search candidates by name"
                className="w-full bg-transparent py-2 pl-2 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
              />
            </div>

            {/* Election filter */}
            <select
              value={electionFilter}
              onChange={(e) => { setElectionFilter(e.target.value); setPage(1) }}
              aria-label="Filter by election"
              className="rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-7 text-sm text-slate-700 transition-all duration-150 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="ALL">All Elections</option>
              {electionOptions.map(([id, name]) => (
                <option key={id} value={String(id)}>{name}</option>
              ))}
            </select>

            {/* Constituency filter */}
            <select
              value={constituencyFilter}
              onChange={(e) => { setConstituencyFilter(e.target.value); setPage(1) }}
              aria-label="Filter by constituency"
              className="rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-7 text-sm text-slate-700 transition-all duration-150 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="ALL">All Constituencies</option>
              {constituencyOptions.map(([id, name]) => (
                <option key={id} value={String(id)}>{name}</option>
              ))}
            </select>

            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
              aria-label="Filter by election status"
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

        {/* Empty — no candidates exist */}
        {!isLoading && !fetchError && candidates.length === 0 && (
          <EmptyState
            icon={<Users className="h-10 w-10 text-slate-300" aria-hidden="true" />}
            title="No candidates yet"
            description="Get started by adding your first candidate."
            action={
              !showForm ? (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => setShowForm(true)}
                >
                  New Candidate
                </Button>
              ) : undefined
            }
          />
        )}

        {/* Empty — filters produced no results */}
        {!isLoading && !fetchError && candidates.length > 0 && displayed.length === 0 && (
          <EmptyState
            icon={<Search className="h-10 w-10 text-slate-300" aria-hidden="true" />}
            title="No matching candidates"
            description="Try a different name or adjust the filters."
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
            <table className="w-full table-fixed" aria-label="Candidates">
              <colgroup>
                <col />
                <col className="hidden w-40 sm:table-column" />
                <col className="w-48" />
                <col className="hidden w-40 md:table-column" />
                <col className="hidden w-28 lg:table-column" />
                <col className="w-16" />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60">
                  <SortableHeader
                    label="Candidate"
                    sortK="candidateName"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="pl-6 pr-3"
                  />
                  <SortableHeader
                    label="Party"
                    sortK="partyName"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="hidden px-3 sm:table-cell"
                  />
                  <SortableHeader
                    label="Election"
                    sortK="electionName"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="px-3"
                  />
                  <SortableHeader
                    label="Constituency"
                    sortK="constituencyName"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="hidden px-3 md:table-cell"
                  />
                  <SortableHeader
                    label="Created"
                    sortK="createdAt"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="hidden px-3 lg:table-cell"
                  />
                  <th scope="col" className="py-3 pr-6 text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {displayed.map((c) => {
                  const badge = STATUS_BADGE[c.electionStatus]
                  return (
                    <tr
                      key={c.candidateId}
                      className="transition-colors duration-150 hover:bg-slate-100"
                    >
                      {/* Candidate name — truncated, clickable */}
                      <td className="overflow-hidden py-3.5 pl-6 pr-3 align-middle">
                        <button
                          type="button"
                          onClick={() => setDetailItem(c)}
                          title={c.candidateName}
                          className="block w-full truncate text-left text-sm font-medium text-indigo-700 underline decoration-transparent underline-offset-2 transition-colors duration-150 hover:text-indigo-800 hover:decoration-indigo-400 focus:outline-none focus-visible:text-indigo-800 focus-visible:decoration-indigo-400"
                        >
                          {c.candidateName}
                        </button>
                      </td>

                      {/* Party — truncated */}
                      <td className="hidden overflow-hidden px-3 py-3.5 align-middle sm:table-cell">
                        <span
                          className="block truncate text-sm text-slate-600"
                          title={c.partyName}
                        >
                          {c.partyName}
                        </span>
                      </td>

                      {/* Election + status badge inline */}
                      <td className="overflow-hidden px-3 py-3.5 align-middle">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="truncate text-sm text-slate-700"
                            title={c.electionName}
                          >
                            {c.electionName}
                          </span>
                          <span
                            className={cn(
                              'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium',
                              badge.cls,
                            )}
                          >
                            {badge.label}
                          </span>
                        </div>
                      </td>

                      {/* Constituency — truncated */}
                      <td className="hidden overflow-hidden px-3 py-3.5 align-middle md:table-cell">
                        <span
                          className="block truncate text-sm text-slate-600"
                          title={c.constituencyName}
                        >
                          {c.constituencyName}
                        </span>
                      </td>

                      {/* Created */}
                      <td className="hidden px-3 py-3.5 align-middle text-sm text-slate-500 lg:table-cell">
                        {formatDate(c.createdAt)}
                      </td>

                      {/* Delete */}
                      <td className="py-3.5 pr-6 align-middle text-right">
                        {c.electionStatus !== 'PUBLISHED' && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(c.candidateId)}
                            disabled={deletingId === c.candidateId}
                            aria-label={`Delete ${c.candidateName}`}
                            className="rounded p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-40"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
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
