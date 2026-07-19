import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsUpDown,
  FileBarChart2,
  Search,
} from 'lucide-react'
import { Button, Card, EmptyState, ErrorBanner, Spinner } from '@/components/common'
import { cn } from '@/utils/cn'
import { electionService } from '@/api/services/electionService'
import type { ElectionItem, ElectionStatus } from '@/api/services/electionService'
import { voterService } from '@/api/services/voterService'
import type { VoterItem } from '@/api/services/voterService'
import { candidateService } from '@/api/services/candidateService'
import type { CandidateItem } from '@/api/services/candidateService'
import { constituencyService } from '@/api/services/constituencyService'
import type { ConstituencyItem } from '@/api/services/constituencyService'

const PAGE_SIZE = 10

type ElectionSortKey = 'electionName' | 'status' | 'startTime' | 'endTime' | 'candidateCount'
type VoterSortKey = 'constituencyName' | 'registered' | 'activated' | 'pending' | 'rate'

const STATUS_BADGE: Record<ElectionStatus, { label: string; cls: string }> = {
  DRAFT:     { label: 'Draft',     cls: 'bg-slate-100 text-slate-600' },
  ACTIVE:    { label: 'Active',    cls: 'bg-green-100 text-green-700' },
  CLOSED:    { label: 'Closed',    cls: 'bg-orange-100 text-orange-700' },
  PUBLISHED: { label: 'Published', cls: 'bg-indigo-100 text-indigo-700' },
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

interface ConstituencyStats {
  constituencyId: number
  constituencyName: string
  registered: number
  activated: number
  pending: number
  rate: number
}

interface ElectionReportRow {
  election: ElectionItem
  candidateCount: number
}

function SortableHeader({
  label,
  sortK,
  currentKey,
  currentDir,
  onSort,
  className,
}: {
  label: string
  sortK: string
  currentKey: string
  currentDir: 'asc' | 'desc'
  onSort: (key: string) => void
  className?: string
}) {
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
            <ChevronUp className="h-3 w-3 text-indigo-500" />
          ) : (
            <ChevronDown className="h-3 w-3 text-indigo-500" />
          )
        ) : (
          <ChevronsUpDown className="h-3 w-3 opacity-40" />
        )}
      </button>
    </th>
  )
}

export default function ReportsPage() {
  const [elections, setElections] = useState<ElectionItem[]>([])
  const [voters, setVoters] = useState<VoterItem[]>([])
  const [candidates, setCandidates] = useState<CandidateItem[]>([])
  const [constituencies, setConstituencies] = useState<ConstituencyItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)

  // Election report controls
  const [electionSearch, setElectionSearch] = useState('')
  const [electionSortKey, setElectionSortKey] = useState<ElectionSortKey>('startTime')
  const [electionSortDir, setElectionSortDir] = useState<'asc' | 'desc'>('desc')
  const [electionPage, setElectionPage] = useState(1)

  // Voter report controls
  const [voterSearch, setVoterSearch] = useState('')
  const [voterSortKey, setVoterSortKey] = useState<VoterSortKey>('registered')
  const [voterSortDir, setVoterSortDir] = useState<'asc' | 'desc'>('desc')
  const [voterPage, setVoterPage] = useState(1)

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    setFetchError(null)
    try {
      const [electionsRes, votersRes, candidatesRes, constituenciesRes] = await Promise.all([
        electionService.getAll(),
        voterService.getAll(),
        candidateService.getAll(),
        constituencyService.getAll(),
      ])
      const firstFailure =
        (!electionsRes.success && electionsRes.message) ||
        (!votersRes.success && votersRes.message) ||
        (!candidatesRes.success && candidatesRes.message) ||
        (!constituenciesRes.success && constituenciesRes.message)
      if (firstFailure) {
        setFetchError(typeof firstFailure === 'string' ? firstFailure : 'Failed to load report data')
      } else {
        setElections(electionsRes.data ?? [])
        setVoters(votersRes.data ?? [])
        setCandidates(candidatesRes.data ?? [])
        setConstituencies(constituenciesRes.data ?? [])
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

  // ── Computed: summary ──────────────────────────────────────────────────────
  const statusCounts = useMemo(() => {
    const c = { DRAFT: 0, ACTIVE: 0, CLOSED: 0, PUBLISHED: 0 }
    elections.forEach((e) => {
      c[e.status] = (c[e.status] ?? 0) + 1
    })
    return c
  }, [elections])

  const activatedCount = useMemo(() => voters.filter((v) => v.activated).length, [voters])

  const uniqueElectionIds = useMemo(
    () => new Set(candidates.map((c) => c.electionId)).size,
    [candidates],
  )

  const uniqueStates = useMemo(
    () => new Set(constituencies.map((c) => c.state)).size,
    [constituencies],
  )

  // ── Computed: candidates per election ──────────────────────────────────────
  const candidatesPerElection = useMemo(() => {
    const map = new Map<number, number>()
    candidates.forEach((c) => map.set(c.electionId, (map.get(c.electionId) ?? 0) + 1))
    return map
  }, [candidates])

  // ── Computed: voter stats by constituency ──────────────────────────────────
  const constituencyStats = useMemo((): ConstituencyStats[] => {
    const map = new Map<number, ConstituencyStats>()
    constituencies.forEach((c) => {
      map.set(c.constituencyId, {
        constituencyId: c.constituencyId,
        constituencyName: c.constituencyName,
        registered: 0,
        activated: 0,
        pending: 0,
        rate: 0,
      })
    })
    voters.forEach((v) => {
      const s = map.get(v.constituencyId)
      if (s) {
        s.registered++
        if (v.activated) s.activated++
        else s.pending++
      }
    })
    return [...map.values()].map((s) => ({
      ...s,
      rate: s.registered > 0 ? Math.round((s.activated / s.registered) * 100) : 0,
    }))
  }, [constituencies, voters])

  // ── Election report: filter + sort + paginate ──────────────────────────────
  const electionRows = useMemo((): ElectionReportRow[] => {
    let rows = elections.map((e) => ({
      election: e,
      candidateCount: candidatesPerElection.get(e.electionId) ?? 0,
    }))
    if (electionSearch.trim()) {
      const q = electionSearch.trim().toLowerCase()
      rows = rows.filter((r) => r.election.electionName.toLowerCase().includes(q))
    }
    rows.sort((a, b) => {
      let cmp = 0
      switch (electionSortKey) {
        case 'electionName':
          cmp = a.election.electionName.localeCompare(b.election.electionName)
          break
        case 'status':
          cmp = a.election.status.localeCompare(b.election.status)
          break
        case 'startTime':
          cmp = a.election.startTime.localeCompare(b.election.startTime)
          break
        case 'endTime':
          cmp = a.election.endTime.localeCompare(b.election.endTime)
          break
        case 'candidateCount':
          cmp = a.candidateCount - b.candidateCount
          break
      }
      return electionSortDir === 'asc' ? cmp : -cmp
    })
    return rows
  }, [elections, candidatesPerElection, electionSearch, electionSortKey, electionSortDir])

  const electionTotalPages = Math.max(1, Math.ceil(electionRows.length / PAGE_SIZE))
  const electionClampedPage = Math.min(electionPage, electionTotalPages)
  const displayedElections = electionRows.slice(
    (electionClampedPage - 1) * PAGE_SIZE,
    electionClampedPage * PAGE_SIZE,
  )

  // ── Voter report: filter + sort + paginate ─────────────────────────────────
  const filteredVoterStats = useMemo(() => {
    let stats = [...constituencyStats]
    if (voterSearch.trim()) {
      const q = voterSearch.trim().toLowerCase()
      stats = stats.filter((s) => s.constituencyName.toLowerCase().includes(q))
    }
    stats.sort((a, b) => {
      let cmp = 0
      switch (voterSortKey) {
        case 'constituencyName':
          cmp = a.constituencyName.localeCompare(b.constituencyName)
          break
        case 'registered':
          cmp = a.registered - b.registered
          break
        case 'activated':
          cmp = a.activated - b.activated
          break
        case 'pending':
          cmp = a.pending - b.pending
          break
        case 'rate':
          cmp = a.rate - b.rate
          break
      }
      return voterSortDir === 'asc' ? cmp : -cmp
    })
    return stats
  }, [constituencyStats, voterSearch, voterSortKey, voterSortDir])

  const voterTotalPages = Math.max(1, Math.ceil(filteredVoterStats.length / PAGE_SIZE))
  const voterClampedPage = Math.min(voterPage, voterTotalPages)
  const displayedVoterStats = filteredVoterStats.slice(
    (voterClampedPage - 1) * PAGE_SIZE,
    voterClampedPage * PAGE_SIZE,
  )

  // ── Sort handlers ──────────────────────────────────────────────────────────
  const handleElectionSort = (key: string) => {
    const k = key as ElectionSortKey
    if (electionSortKey === k) setElectionSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setElectionSortKey(k)
      setElectionSortDir('asc')
    }
    setElectionPage(1)
  }

  const handleVoterSort = (key: string) => {
    const k = key as VoterSortKey
    if (voterSortKey === k) setVoterSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setVoterSortKey(k)
      setVoterSortDir('asc')
    }
    setVoterPage(1)
  }

  const hasData =
    elections.length > 0 ||
    voters.length > 0 ||
    candidates.length > 0 ||
    constituencies.length > 0

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reports</h1>
        <p className="mt-1 text-sm text-slate-500">System-wide summaries derived from live data.</p>
      </div>

      {isLoading && (
        <Card padding="none" className="overflow-hidden">
          <div className="flex items-center justify-center py-20">
            <Spinner size="md" />
          </div>
        </Card>
      )}

      {!isLoading && fetchError && (
        <Card padding="none" className="overflow-hidden">
          <div className="px-6 py-5">
            <ErrorBanner message={fetchError} onDismiss={() => setFetchError(null)} />
            <div className="mt-3">
              <Button variant="secondary" size="sm" onClick={() => void fetchData()}>
                Retry
              </Button>
            </div>
          </div>
        </Card>
      )}

      {!isLoading && !fetchError && !hasData && (
        <EmptyState
          icon={<FileBarChart2 className="h-10 w-10 text-slate-300" aria-hidden="true" />}
          title="No data yet"
          description="Reports will appear once elections, voters, and candidates are created."
        />
      )}

      {!isLoading && !fetchError && hasData && (
        <>
          {/* ── System Overview ───────────────────────────────────────────── */}
          <Card padding="none" className="overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="text-sm font-semibold text-slate-900">System Overview</h2>
            </div>
            <dl className="flex flex-col divide-y divide-slate-100 sm:flex-row sm:divide-x sm:divide-y-0">
              <div className="flex-1 px-6 py-5">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Elections
                </dt>
                <dd className="mt-2 text-2xl font-bold text-slate-900">{elections.length}</dd>
                <dd className="mt-1.5 text-xs text-slate-400">
                  {statusCounts.DRAFT} Draft · {statusCounts.ACTIVE} Active ·{' '}
                  {statusCounts.CLOSED} Closed · {statusCounts.PUBLISHED} Published
                </dd>
              </div>
              <div className="flex-1 px-6 py-5">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Registered Voters
                </dt>
                <dd className="mt-2 text-2xl font-bold text-slate-900">{voters.length}</dd>
                <dd className="mt-1.5 text-xs text-slate-400">
                  {activatedCount} activated · {voters.length - activatedCount} pending
                </dd>
              </div>
              <div className="flex-1 px-6 py-5">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Candidates
                </dt>
                <dd className="mt-2 text-2xl font-bold text-slate-900">{candidates.length}</dd>
                <dd className="mt-1.5 text-xs text-slate-400">
                  Across {uniqueElectionIds} election{uniqueElectionIds !== 1 ? 's' : ''}
                </dd>
              </div>
              <div className="flex-1 px-6 py-5">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Constituencies
                </dt>
                <dd className="mt-2 text-2xl font-bold text-slate-900">{constituencies.length}</dd>
                <dd className="mt-1.5 text-xs text-slate-400">
                  {uniqueStates} state{uniqueStates !== 1 ? 's' : ''}
                </dd>
              </div>
            </dl>
          </Card>

          {/* ── Election Report ───────────────────────────────────────────── */}
          <Card padding="none" className="overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="text-sm font-semibold text-slate-900">Election Report</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {electionSearch.trim()
                  ? `${electionRows.length} of ${elections.length} election${elections.length !== 1 ? 's' : ''}`
                  : `${elections.length} election${elections.length !== 1 ? 's' : ''}`}
              </p>
            </div>

            <div className="border-b border-slate-100 px-6 py-3">
              <div className="flex min-w-[160px] max-w-xs items-center overflow-hidden rounded-lg border border-slate-200 bg-white transition-all duration-150 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
                <Search
                  className="pointer-events-none ml-3 h-4 w-4 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={electionSearch}
                  onChange={(e) => {
                    setElectionSearch(e.target.value)
                    setElectionPage(1)
                  }}
                  placeholder="Search elections…"
                  aria-label="Search elections by name"
                  className="w-full bg-transparent py-2 pl-2 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                />
              </div>
            </div>

            {displayedElections.length === 0 ? (
              <EmptyState
                icon={<Search className="h-10 w-10 text-slate-300" aria-hidden="true" />}
                title="No matching elections"
                description="Try a different search term."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setElectionSearch('')
                      setElectionPage(1)
                    }}
                  >
                    Clear search
                  </Button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full table-fixed" aria-label="Election report">
                  <colgroup>
                    <col />
                    <col className="w-28" />
                    <col className="hidden w-28 sm:table-column" />
                    <col className="hidden w-28 md:table-column" />
                    <col className="w-24" />
                  </colgroup>
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/60">
                      <SortableHeader
                        label="Election"
                        sortK="electionName"
                        currentKey={electionSortKey}
                        currentDir={electionSortDir}
                        onSort={handleElectionSort}
                        className="pl-6 pr-3"
                      />
                      <SortableHeader
                        label="Status"
                        sortK="status"
                        currentKey={electionSortKey}
                        currentDir={electionSortDir}
                        onSort={handleElectionSort}
                        className="px-3"
                      />
                      <SortableHeader
                        label="Start"
                        sortK="startTime"
                        currentKey={electionSortKey}
                        currentDir={electionSortDir}
                        onSort={handleElectionSort}
                        className="hidden px-3 sm:table-cell"
                      />
                      <SortableHeader
                        label="End"
                        sortK="endTime"
                        currentKey={electionSortKey}
                        currentDir={electionSortDir}
                        onSort={handleElectionSort}
                        className="hidden px-3 md:table-cell"
                      />
                      <SortableHeader
                        label="Candidates"
                        sortK="candidateCount"
                        currentKey={electionSortKey}
                        currentDir={electionSortDir}
                        onSort={handleElectionSort}
                        className="px-3 pr-6"
                      />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {displayedElections.map(({ election, candidateCount }) => {
                      const badge = STATUS_BADGE[election.status]
                      return (
                        <tr
                          key={election.electionId}
                          className="transition-colors duration-150 hover:bg-slate-50"
                        >
                          <td className="overflow-hidden py-3.5 pl-6 pr-3 align-middle">
                            <span
                              className="block truncate text-sm font-medium text-slate-900"
                              title={election.electionName}
                            >
                              {election.electionName}
                            </span>
                          </td>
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
                          <td className="hidden px-3 py-3.5 align-middle text-sm text-slate-500 sm:table-cell">
                            {formatDate(election.startTime)}
                          </td>
                          <td className="hidden px-3 py-3.5 align-middle text-sm text-slate-500 md:table-cell">
                            {formatDate(election.endTime)}
                          </td>
                          <td className="px-3 py-3.5 pr-6 align-middle text-sm text-slate-700">
                            {candidateCount}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {electionTotalPages > 1 && displayedElections.length > 0 && (
              <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-6 py-3 sm:flex-row">
                <p className="text-xs text-slate-400">
                  Showing {(electionClampedPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(electionClampedPage * PAGE_SIZE, electionRows.length)} of{' '}
                  {electionRows.length}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
                    disabled={electionClampedPage === 1}
                    onClick={() => setElectionPage(electionClampedPage - 1)}
                    aria-label="Previous page"
                  >
                    Previous
                  </Button>
                  <span className="min-w-[80px] text-center text-xs text-slate-500">
                    Page {electionClampedPage} of {electionTotalPages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={electionClampedPage === electionTotalPages}
                    onClick={() => setElectionPage(electionClampedPage + 1)}
                    aria-label="Next page"
                  >
                    Next
                    <ChevronRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* ── Voter Registration by Constituency ───────────────────────── */}
          <Card padding="none" className="overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="text-sm font-semibold text-slate-900">
                Voter Registration by Constituency
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {voterSearch.trim()
                  ? `${filteredVoterStats.length} of ${constituencyStats.length} constituency${constituencyStats.length !== 1 ? 'ies' : 'y'}`
                  : `${constituencyStats.length} constituency${constituencyStats.length !== 1 ? 'ies' : 'y'}`}
              </p>
            </div>

            <div className="border-b border-slate-100 px-6 py-3">
              <div className="flex min-w-[160px] max-w-xs items-center overflow-hidden rounded-lg border border-slate-200 bg-white transition-all duration-150 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
                <Search
                  className="pointer-events-none ml-3 h-4 w-4 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={voterSearch}
                  onChange={(e) => {
                    setVoterSearch(e.target.value)
                    setVoterPage(1)
                  }}
                  placeholder="Search constituencies…"
                  aria-label="Search constituencies by name"
                  className="w-full bg-transparent py-2 pl-2 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                />
              </div>
            </div>

            {displayedVoterStats.length === 0 ? (
              <EmptyState
                icon={<Search className="h-10 w-10 text-slate-300" aria-hidden="true" />}
                title="No matching constituencies"
                description="Try a different search term."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setVoterSearch('')
                      setVoterPage(1)
                    }}
                  >
                    Clear search
                  </Button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full table-fixed" aria-label="Voter registration report">
                  <colgroup>
                    <col />
                    <col className="w-24" />
                    <col className="hidden w-24 sm:table-column" />
                    <col className="hidden w-24 md:table-column" />
                    <col className="w-20" />
                  </colgroup>
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/60">
                      <SortableHeader
                        label="Constituency"
                        sortK="constituencyName"
                        currentKey={voterSortKey}
                        currentDir={voterSortDir}
                        onSort={handleVoterSort}
                        className="pl-6 pr-3"
                      />
                      <SortableHeader
                        label="Registered"
                        sortK="registered"
                        currentKey={voterSortKey}
                        currentDir={voterSortDir}
                        onSort={handleVoterSort}
                        className="px-3"
                      />
                      <SortableHeader
                        label="Activated"
                        sortK="activated"
                        currentKey={voterSortKey}
                        currentDir={voterSortDir}
                        onSort={handleVoterSort}
                        className="hidden px-3 sm:table-cell"
                      />
                      <SortableHeader
                        label="Pending"
                        sortK="pending"
                        currentKey={voterSortKey}
                        currentDir={voterSortDir}
                        onSort={handleVoterSort}
                        className="hidden px-3 md:table-cell"
                      />
                      <SortableHeader
                        label="Rate"
                        sortK="rate"
                        currentKey={voterSortKey}
                        currentDir={voterSortDir}
                        onSort={handleVoterSort}
                        className="px-3 pr-6"
                      />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {displayedVoterStats.map((stat) => (
                      <tr
                        key={stat.constituencyId}
                        className="transition-colors duration-150 hover:bg-slate-50"
                      >
                        <td className="overflow-hidden py-3.5 pl-6 pr-3 align-middle">
                          <span
                            className="block truncate text-sm font-medium text-slate-900"
                            title={stat.constituencyName}
                          >
                            {stat.constituencyName}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 align-middle text-sm font-medium text-slate-900">
                          {stat.registered}
                        </td>
                        <td className="hidden px-3 py-3.5 align-middle text-sm text-slate-700 sm:table-cell">
                          {stat.activated}
                        </td>
                        <td className="hidden px-3 py-3.5 align-middle text-sm text-slate-700 md:table-cell">
                          {stat.pending}
                        </td>
                        <td className="px-3 py-3.5 pr-6 align-middle">
                          {stat.registered === 0 ? (
                            <span className="text-sm text-slate-300">—</span>
                          ) : (
                            <span
                              className={cn(
                                'text-sm font-medium',
                                stat.rate === 100
                                  ? 'text-green-700'
                                  : stat.rate >= 75
                                    ? 'text-indigo-700'
                                    : stat.rate >= 50
                                      ? 'text-slate-700'
                                      : 'text-orange-600',
                              )}
                            >
                              {stat.rate}%
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {voterTotalPages > 1 && displayedVoterStats.length > 0 && (
              <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-6 py-3 sm:flex-row">
                <p className="text-xs text-slate-400">
                  Showing {(voterClampedPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(voterClampedPage * PAGE_SIZE, filteredVoterStats.length)} of{' '}
                  {filteredVoterStats.length}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
                    disabled={voterClampedPage === 1}
                    onClick={() => setVoterPage(voterClampedPage - 1)}
                    aria-label="Previous page"
                  >
                    Previous
                  </Button>
                  <span className="min-w-[80px] text-center text-xs text-slate-500">
                    Page {voterClampedPage} of {voterTotalPages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={voterClampedPage === voterTotalPages}
                    onClick={() => setVoterPage(voterClampedPage + 1)}
                    aria-label="Next page"
                  >
                    Next
                    <ChevronRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
