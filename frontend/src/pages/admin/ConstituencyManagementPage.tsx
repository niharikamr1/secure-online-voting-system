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
  MapPin,
  Plus,
  Search,
  X,
} from 'lucide-react'
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Spinner,
} from '@/components/common'
import { cn } from '@/utils/cn'
import { constituencyService } from '@/api/services/constituencyService'
import type { ConstituencyItem } from '@/api/services/constituencyService'

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_SIZE = 10

type SortKey = 'constituencyName' | 'state'

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
] as const

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

// ── Form schema ───────────────────────────────────────────────────────────────

const constituencySchema = z.object({
  constituencyName: z
    .string()
    .min(1, 'Constituency name is required')
    .max(255, 'Must be at most 255 characters')
    .regex(
      /^[A-Za-z '\-]+$/,
      'Only letters, spaces, hyphens, and apostrophes are allowed',
    ),
  state: z.string().min(1, 'Please select a state'),
})

type ConstituencyFormData = z.infer<typeof constituencySchema>

// ── Shared styles ─────────────────────────────────────────────────────────────

const inputClass =
  'w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 ' +
  'placeholder-slate-400 transition-all duration-150 ' +
  'focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20'

const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700'
const fieldErrorClass = 'mt-1.5 text-xs text-red-600'

// ── Constituency detail modal ─────────────────────────────────────────────────

function ConstituencyDetailModal({
  constituency,
  onClose,
}: {
  constituency: ConstituencyItem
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
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault()
          last.focus()
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />

      <div ref={panelRef} className="relative w-full max-w-md rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="detail-modal-title"
                className="text-sm font-semibold text-slate-900"
              >
                {constituency.constituencyName}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">Constituency details</p>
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
            <dt className="text-xs font-medium text-slate-500">Constituency Name</dt>
            <dd className="text-sm font-medium text-slate-900">{constituency.constituencyName}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs font-medium text-slate-500">State</dt>
            <dd className="text-sm text-slate-700">{constituency.state}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs font-medium text-slate-500">Created</dt>
            <dd className="text-sm text-slate-700">{formatDate(constituency.createdAt)}</dd>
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

// ── Create Constituency Form ──────────────────────────────────────────────────

interface CreateFormProps {
  onSuccess: () => Promise<void>
  onCancel: () => void
}

function CreateConstituencyForm({ onSuccess, onCancel }: CreateFormProps) {
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ConstituencyFormData>({
    resolver: zodResolver(constituencySchema),
    mode: 'onSubmit',
    reValidateMode: 'onBlur',
  })

  const onSubmit = async (data: ConstituencyFormData) => {
    setFormError(null)
    try {
      const res = await constituencyService.create(data)
      if (res.success) {
        toast.success('Constituency created successfully')
        reset()
        await onSuccess()
      } else {
        setFormError(res.message ?? 'Failed to create constituency')
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      setFormError(
        axiosErr.response?.data?.message ?? 'Failed to create constituency. Please try again.',
      )
    }
  }

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="border-b border-slate-100 bg-slate-50/60 px-6 py-4">
        <h2 className="text-sm font-semibold text-slate-900">Create New Constituency</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          A constituency name must be unique within its state.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="px-6 py-5">
        {formError && (
          <div className="mb-5">
            <ErrorBanner message={formError} onDismiss={() => setFormError(null)} />
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-3">
          {/* Constituency Name */}
          <div className="sm:col-span-2">
            <label htmlFor="constituencyName" className={labelClass}>
              Constituency Name
            </label>
            <input
              id="constituencyName"
              type="text"
              placeholder="e.g. North Bangalore"
              {...register('constituencyName')}
              className={inputClass}
            />
            {errors.constituencyName && (
              <p className={fieldErrorClass} role="alert">
                {errors.constituencyName.message}
              </p>
            )}
          </div>

          {/* State */}
          <div>
            <label htmlFor="state" className={labelClass}>
              Select State
            </label>
            <select id="state" {...register('state')} className={inputClass}>
              <option value="">Select State</option>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {errors.state && (
              <p className={fieldErrorClass} role="alert">
                {errors.state.message}
              </p>
            )}
          </div>

          {/* Form actions */}
          <div className="flex items-center justify-end gap-3 sm:col-span-3">
            <Button
              type="button"
              variant="secondary"
              size="md"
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
            >
              Create Constituency
            </Button>
          </div>
        </div>
      </form>
    </Card>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function ConstituencyManagementPage() {
  const [constituencies, setConstituencies] = useState<ConstituencyItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [detailItem, setDetailItem] = useState<ConstituencyItem | null>(null)

  // ── Filter / sort / page ───────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('')
  const [stateFilter, setStateFilter] = useState('ALL')
  const [sortKey, setSortKey] = useState<SortKey>('createdAt')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchConstituencies = useCallback(async () => {
    setIsLoading(true)
    setFetchError(null)
    try {
      const res = await constituencyService.getAll()
      if (res.success && res.data) {
        setConstituencies(res.data)
      } else {
        setFetchError(res.message ?? 'Failed to load constituencies')
      }
    } catch {
      setFetchError('Failed to load constituencies. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchConstituencies()
  }, [fetchConstituencies])

  // ── Derived distinct states for the filter dropdown ────────────────────────
  const stateOptions = useMemo(
    () => [...new Set(constituencies.map((c) => c.state))].sort(),
    [constituencies],
  )

  // ── Derived: filtered → sorted → paginated ─────────────────────────────────
  const filtered = useMemo(() => {
    let result = [...constituencies]

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      result = result.filter((c) => c.constituencyName.toLowerCase().includes(q))
    }

    if (stateFilter !== 'ALL') {
      result = result.filter((c) => c.state === stateFilter)
    }

    result.sort((a, b) => {
      let cmp = 0
      switch (sortKey) {
        case 'constituencyName':
          cmp = a.constituencyName.localeCompare(b.constituencyName)
          break
        case 'state':
          cmp = a.state.localeCompare(b.state)
          break

      }
      return sortDir === 'asc' ? cmp : -cmp
    })

    return result
  }, [constituencies, searchQuery, stateFilter, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const clampedPage = Math.min(page, totalPages)
  const displayed = filtered.slice((clampedPage - 1) * PAGE_SIZE, clampedPage * PAGE_SIZE)
  const hasFilters = searchQuery.trim() !== '' || stateFilter !== 'ALL'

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
    setStateFilter('ALL')
    setPage(1)
  }

  const handleFormSuccess = useCallback(async () => {
    setShowForm(false)
    await fetchConstituencies()
  }, [fetchConstituencies])

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      {detailItem && (
        <ConstituencyDetailModal
          constituency={detailItem}
          onClose={() => setDetailItem(null)}
        />
      )}

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Constituency Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Define constituencies where candidates contest and voters are assigned.
          </p>
        </div>
        {!showForm && (
          <Button
            variant="primary"
            size="md"
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            onClick={() => setShowForm(true)}
          >
            New Constituency
          </Button>
        )}
      </div>

      {/* ── Create form ──────────────────────────────────────────────────────── */}
      {showForm && (
        <CreateConstituencyForm
          onSuccess={handleFormSuccess}
          onCancel={() => setShowForm(false)}
        />
      )}

      {/* ── Constituencies table card ─────────────────────────────────────────── */}
      <Card padding="none" className="overflow-hidden">

        {/* Card header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Constituencies</h2>
            {(isLoading || hasFilters || constituencies.length > 0) && (
              <p className="mt-0.5 text-xs text-slate-400">
                {isLoading
                  ? 'Loading…'
                  : hasFilters
                  ? `${filtered.length} of ${constituencies.length} constituency${constituencies.length !== 1 ? 'ies' : ''}`
                  : `${constituencies.length} constituency${constituencies.length !== 1 ? 'ies' : ''} total`}
              </p>
            )}
          </div>
          {fetchError && !isLoading && (
            <Button variant="ghost" size="sm" onClick={() => void fetchConstituencies()}>
              Retry
            </Button>
          )}
        </div>

        {/* Search + filter toolbar */}
        {!isLoading && !fetchError && constituencies.length > 0 && (
          <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-3">
            <div className="flex flex-1 items-center overflow-hidden rounded-lg border border-slate-200 bg-white transition-all duration-150 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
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
                  placeholder="Search constituencies..."
                  aria-label="Search constituencies by name"
                  className="w-full bg-transparent py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                />
              </div>
              <div className="h-5 w-px shrink-0 bg-slate-200" aria-hidden="true" />
              <select
                value={stateFilter}
                onChange={(e) => {
                  setStateFilter(e.target.value)
                  setPage(1)
                }}
                aria-label="Filter by state"
                className="bg-transparent py-2 pl-3 pr-7 text-sm text-slate-700 focus:outline-none"
              >
                <option value="ALL">All States</option>
                {stateOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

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

        {/* Empty — no constituencies in backend */}
        {!isLoading && !fetchError && constituencies.length === 0 && (
          <EmptyState
            icon={<MapPin className="h-10 w-10 text-slate-300" aria-hidden="true" />}
            title="No constituencies yet"
            description="Get started by creating your first constituency."
            action={
              !showForm ? (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => setShowForm(true)}
                >
                  New Constituency
                </Button>
              ) : undefined
            }
          />
        )}

        {/* Empty — filters produced no results */}
        {!isLoading && !fetchError && constituencies.length > 0 && displayed.length === 0 && (
          <EmptyState
            icon={<Search className="h-10 w-10 text-slate-300" aria-hidden="true" />}
            title="No matching constituencies"
            description="Try a different name or change the state filter."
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
            <table className="min-w-full" aria-label="Constituencies">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60">
                  <SortableHeader
                    label="Constituency Name"
                    sortK="constituencyName"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="pl-6 pr-4"
                  />
                  <SortableHeader
                    label="State"
                    sortK="state"
                    currentKey={sortKey}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="px-4"
                  />
                  <th
                    scope="col"
                    className="px-4 py-3 pr-6 text-left text-xs font-medium uppercase tracking-wide text-slate-500"
                  >
                    Created
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {displayed.map((c) => (
                  <tr
                    key={c.constituencyId}
                    className="transition-colors duration-150 hover:bg-slate-100"
                  >
                    <td className="py-3.5 pl-6 pr-4 align-middle">
                      <button
                        type="button"
                        onClick={() => setDetailItem(c)}
                        className="text-left text-sm font-medium text-indigo-700 underline decoration-transparent underline-offset-2 transition-colors duration-150 hover:text-indigo-800 hover:decoration-indigo-400 focus:outline-none focus-visible:text-indigo-800 focus-visible:decoration-indigo-400"
                      >
                        {c.constituencyName}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 align-middle">
                      <span className="text-sm text-slate-600">{c.state}</span>
                    </td>
                    <td className="px-4 py-3.5 pr-6 align-middle text-sm text-slate-500">
                      {formatDate(c.createdAt)}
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
