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
  UserCheck,
  X,
} from 'lucide-react'
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  PasswordInput,
  Spinner,
} from '@/components/common'
import { cn } from '@/utils/cn'
import { voterService } from '@/api/services/voterService'
import type { VoterItem } from '@/api/services/voterService'
import { constituencyService } from '@/api/services/constituencyService'
import type { ConstituencyItem } from '@/api/services/constituencyService'

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_SIZE = 10

type SortKey = 'voterId' | 'fullName' | 'constituencyName' | 'createdAt'

const STATUS_BADGE = {
  true:  { label: 'Active',  cls: 'bg-green-100 text-green-700' },
  false: { label: 'Pending', cls: 'bg-amber-100 text-amber-700' },
} as const

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

// ── Form schema ───────────────────────────────────────────────────────────────

const voterSchema = z.object({
  voterId: z
    .string()
    .min(1, 'Voter ID is required')
    .max(20, 'Must be at most 20 characters'),
  fullName: z
    .string()
    .min(1, 'Full name is required')
    .max(255, 'Must be at most 255 characters')
    .regex(/^[A-Za-z '\-]+$/, 'Only letters, spaces, hyphens, and apostrophes are allowed'),
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Must be a valid email address'),
  aadhaarNumber: z
    .string()
    .min(1, 'Aadhaar number is required')
    .regex(/^\d{12}$/, 'Aadhaar must be exactly 12 digits'),
  constituencyId: z.coerce.number().min(1, 'Please select a constituency'),
})

type VoterFormData = z.infer<typeof voterSchema>

// ── Shared styles ─────────────────────────────────────────────────────────────

const inputClass =
  'w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 ' +
  'placeholder-slate-400 transition-all duration-150 ' +
  'focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20'

const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700'
const fieldErrorClass = 'mt-1.5 text-xs text-red-600'

// ── Voter detail modal ────────────────────────────────────────────────────────

function VoterDetailModal({
  voter,
  onClose,
}: {
  voter: VoterItem
  onClose: () => void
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

  const badge = STATUS_BADGE[String(voter.activated) as 'true' | 'false']

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voter-detail-title"
    >
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />

      <div ref={panelRef} className="relative w-full max-w-md rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="voter-detail-title"
                className="text-sm font-semibold text-slate-900"
              >
                {voter.fullName}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">Voter details</p>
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
            <dt className="text-xs font-medium text-slate-500">Voter ID</dt>
            <dd className="font-mono text-sm font-medium text-slate-900">{voter.voterId}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs font-medium text-slate-500">Full Name</dt>
            <dd className="text-sm text-slate-700">{voter.fullName}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs font-medium text-slate-500">Email</dt>
            <dd className="text-sm text-slate-700">{voter.email}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs font-medium text-slate-500">Constituency</dt>
            <dd className="text-sm text-slate-700">{voter.constituencyName}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs font-medium text-slate-500">Account Status</dt>
            <dd>
              <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-medium', badge.cls)}>
                {badge.label}
              </span>
            </dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs font-medium text-slate-500">Registered</dt>
            <dd className="text-sm text-slate-700">{formatDate(voter.createdAt)}</dd>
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

// ── Create voter form ─────────────────────────────────────────────────────────

interface CreateFormProps {
  constituencies: ConstituencyItem[]
  onSuccess: () => void
  onCancel: () => void
}

function CreateVoterForm({ constituencies, onSuccess, onCancel }: CreateFormProps) {
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<VoterFormData>({
    resolver: zodResolver(voterSchema),
    mode: 'onSubmit',
    reValidateMode: 'onBlur',
  })

  const onSubmit = async (data: VoterFormData) => {
    setFormError(null)
    try {
      const res = await voterService.create({
        voterId: data.voterId.trim(),
        fullName: data.fullName.trim(),
        email: data.email.trim(),
        aadhaarNumber: data.aadhaarNumber,
        constituencyId: data.constituencyId,
      })
      if (res.success) {
        toast.success('Voter registered successfully')
        reset()
        onSuccess()
      } else {
        setFormError(res.message ?? 'Failed to register voter')
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      setFormError(
        axiosErr.response?.data?.message ?? 'Failed to register voter. Please try again.',
      )
    }
  }

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="border-b border-slate-100 bg-slate-50/60 px-6 py-4">
        <h2 className="text-sm font-semibold text-slate-900">Register New Voter</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          The voter will need to activate their account before they can log in.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="px-6 py-5">
        {formError && (
          <div className="mb-5">
            <ErrorBanner message={formError} onDismiss={() => setFormError(null)} />
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-4">
          {/* Voter ID */}
          <div className="sm:col-span-1">
            <label htmlFor="voterId" className={labelClass}>
              Voter ID
            </label>
            <input
              id="voterId"
              type="text"
              placeholder="e.g. ABC1234567"
              {...register('voterId')}
              className={inputClass}
              maxLength={20}
            />
            {errors.voterId && (
              <p className={fieldErrorClass} role="alert">
                {errors.voterId.message}
              </p>
            )}
          </div>

          {/* Full Name */}
          <div className="sm:col-span-3">
            <label htmlFor="fullName" className={labelClass}>
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              placeholder="e.g. Priya Sharma"
              {...register('fullName')}
              className={inputClass}
            />
            {errors.fullName && (
              <p className={fieldErrorClass} role="alert">
                {errors.fullName.message}
              </p>
            )}
          </div>

          {/* Email */}
          <div className="sm:col-span-2">
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              type="email"
              placeholder="voter@example.com"
              {...register('email')}
              className={inputClass}
            />
            {errors.email && (
              <p className={fieldErrorClass} role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          {/* Aadhaar Number */}
          <div className="sm:col-span-2">
            <label htmlFor="aadhaarNumber" className={labelClass}>
              Aadhaar Number
            </label>
            <PasswordInput
              id="aadhaarNumber"
              toggleLabel="Aadhaar number"
              inputMode="numeric"
              placeholder="12-digit number"
              autoComplete="off"
              {...register('aadhaarNumber')}
              className={inputClass}
            />
            {errors.aadhaarNumber ? (
              <p className={fieldErrorClass} role="alert">
                {errors.aadhaarNumber.message}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-400">
                Stored as a secure hash — never recoverable.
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
              Register Voter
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

export default function VoterManagementPage() {
  const [voters, setVoters] = useState<VoterItem[]>([])
  const [constituencies, setConstituencies] = useState<ConstituencyItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [detailItem, setDetailItem] = useState<VoterItem | null>(null)

  // ── Filter / sort / page ───────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('')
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
      const [votersRes, constituenciesRes] = await Promise.all([
        voterService.getAll(),
        constituencyService.getAll(),
      ])
      if (votersRes.success) {
        setVoters(votersRes.data ?? [])
      } else {
        setFetchError(votersRes.message ?? 'Failed to load voters')
      }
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

  // ── Constituency filter options (derived from actual voter data) ────────────
  const constituencyOptions = useMemo(
    () =>
      [
        ...new Map(voters.map((v) => [v.constituencyId, v.constituencyName])).entries(),
      ].sort((a, b) => a[1].localeCompare(b[1])),
    [voters],
  )

  // ── Derived: filtered → sorted → paginated ─────────────────────────────────
  const filtered = useMemo(() => {
    let result = [...voters]

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      result = result.filter(
        (v) =>
          v.fullName.toLowerCase().includes(q) ||
          v.voterId.toLowerCase().includes(q),
      )
    }

    if (constituencyFilter !== 'ALL') {
      result = result.filter((v) => String(v.constituencyId) === constituencyFilter)
    }

    if (statusFilter === 'ACTIVE') {
      result = result.filter((v) => v.activated)
    } else if (statusFilter === 'PENDING') {
      result = result.filter((v) => !v.activated)
    }

    result.sort((a, b) => {
      let cmp = 0
      switch (sortKey) {
        case 'voterId':
          cmp = a.voterId.localeCompare(b.voterId)
          break
        case 'fullName':
          cmp = a.fullName.localeCompare(b.fullName)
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
  }, [voters, searchQuery, constituencyFilter, statusFilter, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const clampedPage = Math.min(page, totalPages)
  const displayed = filtered.slice((clampedPage - 1) * PAGE_SIZE, clampedPage * PAGE_SIZE)
  const hasFilters =
    searchQuery.trim() !== '' ||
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

  const clearFilters = () => {
    setSearchQuery('')
    setConstituencyFilter('ALL')
    setStatusFilter('ALL')
    setPage(1)
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      {detailItem && (
        <VoterDetailModal
          voter={detailItem}
          onClose={() => setDetailItem(null)}
        />
      )}

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Voter Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Register and manage voters across constituencies.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          onClick={() => setShowForm((v) => !v)}
          aria-expanded={showForm}
        >
          {showForm ? 'Hide Form' : 'New Voter'}
        </Button>
      </div>

      {/* ── Create form ─────────────────────────────────────────────────────── */}
      {showForm && (
        <CreateVoterForm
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
            <h2 className="text-sm font-semibold text-slate-900">Voters</h2>
            {(isLoading || hasFilters || voters.length > 0) && (
              <p className="mt-0.5 text-xs text-slate-400">
                {isLoading
                  ? 'Loading…'
                  : hasFilters
                  ? `${filtered.length} of ${voters.length} voter${voters.length !== 1 ? 's' : ''}`
                  : `${voters.length} voter${voters.length !== 1 ? 's' : ''} total`}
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
        {!isLoading && !fetchError && voters.length > 0 && (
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
                placeholder="Search by name or voter ID..."
                aria-label="Search voters by name or voter ID"
                className="w-full bg-transparent py-2 pl-2 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
              />
            </div>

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
              aria-label="Filter by account status"
              className="rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-7 text-sm text-slate-700 transition-all duration-150 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING">Pending</option>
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

        {/* Empty — no voters exist */}
        {!isLoading && !fetchError && voters.length === 0 && (
          <EmptyState
            icon={<UserCheck className="h-10 w-10 text-slate-300" aria-hidden="true" />}
            title="No voters yet"
            description="Get started by registering your first voter."
            action={
              !showForm ? (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => setShowForm(true)}
                >
                  New Voter
                </Button>
              ) : undefined
            }
          />
        )}

        {/* Empty — filters produced no results */}
        {!isLoading && !fetchError && voters.length > 0 && displayed.length === 0 && (
          <EmptyState
            icon={<Search className="h-10 w-10 text-slate-300" aria-hidden="true" />}
            title="No matching voters"
            description="Try a different name, voter ID, or adjust the filters."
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
            <table className="w-full table-fixed" aria-label="Voters">
              <colgroup>
                {/* Voter ID — fixed */}
                <col className="w-32" />
                {/* Full Name — flexible */}
                <col />
                {/* Email — fixed, hidden on mobile */}
                <col className="hidden w-48 sm:table-column" />
                {/* Constituency — fixed, hidden on tablet */}
                <col className="hidden w-36 md:table-column" />
                {/* Status — fixed */}
                <col className="w-24" />
                {/* Created — fixed, hidden on small desktop */}
                <col className="hidden w-24 lg:table-column" />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60">
                  <SortableHeader
                    label="Voter ID"
                    sortK="voterId"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="pl-6 pr-3"
                  />
                  <SortableHeader
                    label="Name"
                    sortK="fullName"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="px-3"
                  />
                  <th
                    scope="col"
                    className="hidden px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 sm:table-cell"
                  >
                    Email
                  </th>
                  <SortableHeader
                    label="Constituency"
                    sortK="constituencyName"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="hidden px-3 md:table-cell"
                  />
                  <th
                    scope="col"
                    className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500"
                  >
                    Status
                  </th>
                  <SortableHeader
                    label="Created"
                    sortK="createdAt"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="hidden px-3 pr-6 lg:table-cell"
                  />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {displayed.map((v) => {
                  const badge = STATUS_BADGE[String(v.activated) as 'true' | 'false']
                  return (
                    <tr
                      key={v.voterId}
                      className="transition-colors duration-150 hover:bg-slate-100"
                    >
                      {/* Voter ID — monospace, truncated */}
                      <td className="overflow-hidden py-3.5 pl-6 pr-3 align-middle">
                        <span
                          className="block truncate font-mono text-xs text-slate-600"
                          title={v.voterId}
                        >
                          {v.voterId}
                        </span>
                      </td>

                      {/* Full Name — clickable, opens detail modal */}
                      <td className="overflow-hidden px-3 py-3.5 align-middle">
                        <button
                          type="button"
                          onClick={() => setDetailItem(v)}
                          title={v.fullName}
                          className="block w-full truncate text-left text-sm font-medium text-indigo-700 underline decoration-transparent underline-offset-2 transition-colors duration-150 hover:text-indigo-800 hover:decoration-indigo-400 focus:outline-none focus-visible:text-indigo-800 focus-visible:decoration-indigo-400"
                        >
                          {v.fullName}
                        </button>
                      </td>

                      {/* Email — truncated */}
                      <td className="hidden overflow-hidden px-3 py-3.5 align-middle sm:table-cell">
                        <span
                          className="block truncate text-sm text-slate-600"
                          title={v.email}
                        >
                          {v.email}
                        </span>
                      </td>

                      {/* Constituency — truncated */}
                      <td className="hidden overflow-hidden px-3 py-3.5 align-middle md:table-cell">
                        <span
                          className="block truncate text-sm text-slate-600"
                          title={v.constituencyName}
                        >
                          {v.constituencyName}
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

                      {/* Created */}
                      <td className="hidden px-3 py-3.5 pr-6 align-middle text-sm text-slate-500 lg:table-cell">
                        {formatDate(v.createdAt)}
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
