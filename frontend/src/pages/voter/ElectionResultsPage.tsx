import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Calendar, MapPin, Trophy, User } from 'lucide-react'
import { Badge, Button, Card, ErrorBanner, Spinner } from '@/components/common'
import { resultService } from '@/api/services/resultService'
import type { CandidateResultEntry, ElectionResultData } from '@/api/services/resultService'
import { ROUTES } from '@/constants'

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDateTime(iso: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

// ── Rank badge ────────────────────────────────────────────────────────────────

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-700">
        1
      </span>
    )
  }
  if (rank === 2) {
    return (
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600">
        2
      </span>
    )
  }
  if (rank === 3) {
    return (
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-orange-50 text-sm font-bold text-orange-700">
        3
      </span>
    )
  }
  return (
    <span className="inline-flex h-7 w-7 items-center justify-center text-sm font-medium text-slate-400">
      {rank}
    </span>
  )
}

// ── Constituency results section ──────────────────────────────────────────────

interface ConstituencyResultsProps {
  constituencyName: string
  entries: CandidateResultEntry[]
}

function ConstituencyResults({ constituencyName, entries }: ConstituencyResultsProps) {
  const sorted = useMemo(
    () => [...entries].sort((a, b) => b.voteCount - a.voteCount),
    [entries],
  )
  const maxVotes = Math.max(...sorted.map((e) => e.voteCount), 1)
  const totalVotes = sorted.reduce((sum, e) => sum + e.voteCount, 0)
  const winner = sorted[0]

  return (
    <Card padding="none" className="overflow-hidden">
      {/* Constituency header */}
      <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/60 px-6 py-3">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-slate-700">{constituencyName}</h3>
        <span className="ml-auto text-xs text-slate-400">
          {totalVotes} vote{totalVotes !== 1 ? 's' : ''} cast
        </span>
      </div>

      {/* Winner banner */}
      {winner && totalVotes > 0 && (
        <div className="flex items-center gap-3 border-b border-amber-100 bg-amber-50/60 px-6 py-3">
          <Trophy className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
          <p className="text-sm font-medium text-amber-800">
            {winner.candidateName}
            <span className="ml-1.5 font-normal text-amber-600">({winner.partyName})</span>
            <span className="ml-1.5 font-normal text-amber-600">wins with {winner.voteCount} vote{winner.voteCount !== 1 ? 's' : ''}</span>
          </p>
        </div>
      )}

      {/* No votes cast */}
      {totalVotes === 0 && (
        <p className="px-6 py-6 text-center text-sm text-slate-400">
          No votes were cast in this constituency.
        </p>
      )}

      {/* Candidate rows */}
      {totalVotes > 0 && (
        <ul role="list" className="divide-y divide-slate-50">
          {sorted.map((entry, idx) => {
            const pct = Math.round((entry.voteCount / maxVotes) * 100)
            const isWinner = idx === 0
            return (
              <li
                key={entry.candidateId}
                className={`px-6 py-4 ${isWinner ? 'bg-amber-50/30' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <RankBadge rank={idx + 1} />

                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100">
                    <User className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {entry.candidateName}
                      </p>
                      {isWinner && (
                        <Badge variant="warning">Winner</Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{entry.partyName}</p>

                    {/* Vote bar */}
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${isWinner ? 'bg-amber-400' : 'bg-slate-300'}`}
                          style={{ width: `${pct}%` }}
                          aria-label={`${pct}% of leading vote count`}
                        />
                      </div>
                      <span className="w-16 shrink-0 text-right text-xs font-medium text-slate-600">
                        {entry.voteCount} vote{entry.voteCount !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ElectionResultsPage() {
  const { electionId } = useParams<{ electionId: string }>()
  const navigate = useNavigate()

  const [result, setResult] = useState<ElectionResultData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchResults = useCallback(async (id: number) => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await resultService.getResults(id)
      if (res.success && res.data) {
        setResult(res.data)
      } else {
        setError(res.message ?? 'Failed to load results.')
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      setError(axiosErr.response?.data?.message ?? 'Failed to load results. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const id = Number(electionId)
    if (!electionId || isNaN(id)) {
      navigate(ROUTES.VOTER.RESULTS_LIST, { replace: true })
      return
    }
    void fetchResults(id)
  }, [electionId, navigate, fetchResults])

  // Group results by constituency, preserving vote-count order within each group
  const byConstituency = useMemo(() => {
    if (!result?.results?.length) return []
    const map = new Map<string, CandidateResultEntry[]>()
    for (const entry of result.results) {
      if (!map.has(entry.constituencyName)) map.set(entry.constituencyName, [])
      map.get(entry.constituencyName)!.push(entry)
    }
    return Array.from(map.entries()).map(([name, entries]) => ({ name, entries }))
  }, [result])

  return (
    <div className="mx-auto max-w-3xl space-y-5">

      {/* ── Back + title ────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(ROUTES.VOTER.RESULTS_LIST)}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          aria-label="Back to published results"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-slate-900">
            {result?.electionName ?? 'Election Results'}
          </h2>
          <p className="text-xs text-slate-400">Published election results</p>
        </div>
      </div>

      {/* ── Loading ─────────────────────────────────────────────────────────── */}
      {isLoading && (
        <Card padding="md">
          <div className="flex items-center justify-center py-10">
            <Spinner size="sm" />
          </div>
        </Card>
      )}

      {/* ── Error ───────────────────────────────────────────────────────────── */}
      {!isLoading && error && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-5 py-4">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
          <div className="mt-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void fetchResults(Number(electionId))}
            >
              Retry
            </Button>
          </div>
        </div>
      )}

      {/* ── Results ─────────────────────────────────────────────────────────── */}
      {!isLoading && !error && result && (
        <>
          {/* Meta card */}
          <Card padding="md">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />
                <span className="text-sm font-semibold text-slate-800">{result.electionName}</span>
              </div>
              <Badge variant="info">Published</Badge>
              {result.publishedAt && (
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  Published {formatDateTime(result.publishedAt)}
                </span>
              )}
            </div>
          </Card>

          {/* No results at all */}
          {byConstituency.length === 0 && (
            <Card padding="md">
              <p className="py-6 text-center text-sm text-slate-400">
                No results available for this election.
              </p>
            </Card>
          )}

          {/* Per-constituency results */}
          {byConstituency.map(({ name, entries }) => (
            <ConstituencyResults
              key={name}
              constituencyName={name}
              entries={entries}
            />
          ))}
        </>
      )}
    </div>
  )
}
