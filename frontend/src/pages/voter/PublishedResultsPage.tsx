import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Trophy } from 'lucide-react'
import { Badge, Button, Card, EmptyState, ErrorBanner, Spinner } from '@/components/common'
import { electionService } from '@/api/services/electionService'
import type { ElectionItem } from '@/api/services/electionService'
import { ROUTES } from '@/constants'

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function PublishedResultsPage() {
  const [elections, setElections] = useState<ElectionItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)

  const fetchElections = useCallback(async () => {
    setIsLoading(true)
    setFetchError(null)
    try {
      const res = await electionService.getAvailableForVoter()
      if (!res.success) {
        setFetchError(res.message ?? 'Failed to load results')
      } else {
        setElections(res.data ?? [])
      }
    } catch {
      setFetchError('Failed to load published results. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchElections()
  }, [fetchElections])

  const published = useMemo(
    () =>
      elections
        .filter((e) => e.status === 'PUBLISHED')
        .sort((a, b) => b.endTime.localeCompare(a.endTime)),
    [elections],
  )

  return (
    <div className="mx-auto max-w-5xl space-y-6">

      {/* ── Error banner ─────────────────────────────────────────────────────── */}
      {!isLoading && fetchError && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-5 py-4">
          <ErrorBanner message={fetchError} onDismiss={() => setFetchError(null)} />
          <div className="mt-3">
            <Button variant="secondary" size="sm" onClick={() => void fetchElections()}>
              Retry
            </Button>
          </div>
        </div>
      )}

      {/* ── Results table card ───────────────────────────────────────────────── */}
      <Card padding="none" className="overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Published Results</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            {!isLoading && !fetchError
              ? `${published.length} election${published.length !== 1 ? 's' : ''} with published results`
              : 'Election results available to view'}
          </p>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <Spinner size="sm" />
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !fetchError && published.length === 0 && (
          <div className="py-12">
            <EmptyState
              icon={<Trophy className="h-12 w-12" aria-hidden="true" />}
              title="No results published yet"
              description="Election results will appear here once the election authority publishes them."
            />
          </div>
        )}

        {/* Table */}
        {!isLoading && !fetchError && published.length > 0 && (
          <div className="overflow-x-auto">
            <table className="table-fixed w-full" aria-label="Published election results">
              <colgroup>
                <col className="w-[45%]" />
                <col className="w-[15%]" />
                <col className="hidden sm:table-column w-[17%]" />
                <col className="hidden md:table-column w-[17%]" />
                <col className="w-[6%]" />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60">
                  <th scope="col" className="py-3 pl-6 pr-4 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Election
                  </th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Status
                  </th>
                  <th scope="col" className="hidden px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400 sm:table-cell">
                    Start Date
                  </th>
                  <th scope="col" className="hidden px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400 md:table-cell">
                    End Date
                  </th>
                  <th scope="col" className="py-3 pl-4 pr-6 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {published.map((election) => (
                  <tr
                    key={election.electionId}
                    className="transition-all duration-150 hover:bg-slate-50/80"
                  >
                    <td className="py-4 pl-6 pr-4 align-middle">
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
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
