import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ShieldOff,
  User,
  Vote,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Spinner,
} from '@/components/common'
import { electionService } from '@/api/services/electionService'
import type { ElectionItem } from '@/api/services/electionService'
import { voterProfileService } from '@/api/services/voterProfileService'
import { candidateService } from '@/api/services/candidateService'
import type { CandidateItem } from '@/api/services/candidateService'
import { voteService } from '@/api/services/voteService'

// ── Types ─────────────────────────────────────────────────────────────────────

type ElectionEligibility = 'eligible' | 'voted' | 'not_enrolled'

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function formatDateTime(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

// ── Candidate card ────────────────────────────────────────────────────────────

interface CandidateCardProps {
  candidate: CandidateItem
  selected: boolean
  onSelect: (id: number) => void
}

function CandidateCard({ candidate, selected, onSelect }: CandidateCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(candidate.candidateId)}
      className={`w-full rounded-xl border-2 p-4 text-left transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2
        ${selected
          ? 'border-indigo-500 bg-indigo-50/40 shadow-sm'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
        }`}
      aria-pressed={selected}
      aria-label={`Select ${candidate.candidateName} from ${candidate.partyName}`}
    >
      <div className="flex items-center gap-4">
        {/* Radio indicator */}
        <div
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors
            ${selected ? 'border-indigo-500 bg-indigo-500' : 'border-slate-300 bg-white'}`}
          aria-hidden="true"
        >
          {selected && <div className="h-2 w-2 rounded-full bg-white" />}
        </div>

        {/* Avatar */}
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100">
          <User className="h-5 w-5 text-slate-500" aria-hidden="true" />
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">
            {candidate.candidateName}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-500">{candidate.partyName}</p>
        </div>

        {/* Constituency badge */}
        <span className="hidden shrink-0 text-xs text-slate-400 sm:block">
          {candidate.constituencyName}
        </span>
      </div>
    </button>
  )
}

// ── Vote success panel ────────────────────────────────────────────────────────

interface VoteSuccessProps {
  electionName: string
  candidateName: string
  partyName: string
  onBack: () => void
}

function VoteSuccess({ electionName, candidateName, partyName, onBack }: VoteSuccessProps) {
  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex flex-col items-center gap-5 px-8 py-14 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
          <CheckCircle2 className="h-9 w-9 text-emerald-600" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Vote Cast Successfully!</h2>
          <p className="mt-2 text-sm text-slate-500">
            Your vote for{' '}
            <span className="font-semibold text-slate-700">{candidateName}</span>
            {' '}({partyName}) in{' '}
            <span className="font-semibold text-slate-700">{electionName}</span>{' '}
            has been recorded.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Your vote is anonymous and cannot be changed.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={onBack}>
          ← Back to Elections
        </Button>
      </div>
    </Card>
  )
}

// ── Election card (list view) ─────────────────────────────────────────────────

interface ElectionCardProps {
  election: ElectionItem
  eligibility: ElectionEligibility
  votedAt: string | null
  onVote: (election: ElectionItem) => void
}

function ElectionCard({ election, eligibility, votedAt, onVote }: ElectionCardProps) {
  return (
    <Card padding="md" className="flex flex-col gap-4 sm:flex-row sm:items-start">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl
          ${eligibility === 'voted' ? 'bg-emerald-50' : eligibility === 'not_enrolled' ? 'bg-slate-100' : 'bg-indigo-50'}`}
        aria-hidden="true"
      >
        {eligibility === 'voted' ? (
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
        ) : eligibility === 'not_enrolled' ? (
          <ShieldOff className="h-5 w-5 text-slate-400" />
        ) : (
          <Vote className="h-5 w-5 text-indigo-600" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start gap-2">
          <h3 className="truncate text-sm font-semibold text-slate-900" title={election.electionName}>
            {election.electionName}
          </h3>
          <Badge variant="success">Active</Badge>
          {eligibility === 'voted' && <Badge variant="info">Voted</Badge>}
          {eligibility === 'not_enrolled' && <Badge variant="default">Not Enrolled</Badge>}
        </div>

        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
            Starts: {formatDate(election.startTime)}
          </span>
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
            Ends: {formatDate(election.endTime)}
          </span>
        </div>

        {eligibility === 'voted' && votedAt && (
          <p className="mt-1.5 text-xs text-emerald-600">
            You voted on {formatDateTime(votedAt)}
          </p>
        )}
        {eligibility === 'not_enrolled' && (
          <p className="mt-1.5 text-xs text-slate-400">
            You are not enrolled to vote in this election.
          </p>
        )}
      </div>

      <div className="shrink-0 sm:pl-2">
        {eligibility === 'eligible' && (
          <button
            type="button"
            onClick={() => onVote(election)}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            Vote Now →
          </button>
        )}
        {eligibility === 'voted' && (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Vote Submitted
          </span>
        )}
      </div>
    </Card>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function CastVotePage() {
  // ── Elections list state ────────────────────────────────────────────────────
  const [elections, setElections] = useState<ElectionItem[]>([])
  const [eligibilityMap, setEligibilityMap] = useState<Record<number, ElectionEligibility>>({})
  const [votedAtMap, setVotedAtMap] = useState<Record<number, string | null>>({})
  const [voterConstituency, setVoterConstituency] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)

  // ── Vote flow state ─────────────────────────────────────────────────────────
  const [selectedElection, setSelectedElection] = useState<ElectionItem | null>(null)
  const [candidates, setCandidates] = useState<CandidateItem[]>([])
  const [candidatesLoading, setCandidatesLoading] = useState(false)
  const [candidatesError, setCandidatesError] = useState<string | null>(null)
  const [selectedCandidateId, setSelectedCandidateId] = useState<number | null>(null)
  const [showConfirm, setShowConfirm] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [voteSuccess, setVoteSuccess] = useState(false)
  const [votedCandidate, setVotedCandidate] = useState<CandidateItem | null>(null)
  // Set when participation re-check on flow entry reveals vote already cast (multiple tabs / re-entry)
  const [alreadyVotedInFlow, setAlreadyVotedInFlow] = useState(false)

  // ── Fetch elections + participation ─────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setIsLoading(true)
    setFetchError(null)
    try {
      const [electionsRes, profileRes] = await Promise.all([
        electionService.getAvailableForVoter(),
        voterProfileService.getProfile(),
      ])
      if (!electionsRes.success) {
        setFetchError(electionsRes.message ?? 'Failed to load elections')
        return
      }
      if (profileRes.success && profileRes.data) {
        setVoterConstituency(profileRes.data.constituency)
      }
      const active = (electionsRes.data ?? []).filter((e) => e.status === 'ACTIVE')
      setElections(active)
      if (active.length === 0) return

      const results = await Promise.allSettled(
        active.map((e) => voterProfileService.getParticipationStatus(e.electionId)),
      )
      const eligibility: Record<number, ElectionEligibility> = {}
      const votedAt: Record<number, string | null> = {}
      active.forEach((election, idx) => {
        const result = results[idx]
        if (result.status === 'fulfilled' && result.value.success) {
          const { hasVoted, votedAt: vAt } = result.value.data!
          eligibility[election.electionId] = hasVoted ? 'voted' : 'eligible'
          votedAt[election.electionId] = vAt ?? null
        } else {
          eligibility[election.electionId] = 'not_enrolled'
          votedAt[election.electionId] = null
        }
      })
      setEligibilityMap(eligibility)
      setVotedAtMap(votedAt)
    } catch {
      setFetchError('Failed to load available elections. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { void fetchData() }, [fetchData])

  // ── Enter vote flow for a specific election ─────────────────────────────────
  const handleVoteClick = useCallback(async (election: ElectionItem) => {
    setSelectedElection(election)
    setSelectedCandidateId(null)
    setSubmitError(null)
    setVoteSuccess(false)
    setAlreadyVotedInFlow(false)
    setVotedCandidate(null)
    setCandidates([])
    setCandidatesError(null)
    setCandidatesLoading(true)

    try {
      // Re-verify participation status — catches multiple-tab and re-entry scenarios
      const [participationRes, candidatesRes, profileRes] = await Promise.all([
        voterProfileService.getParticipationStatus(election.electionId),
        candidateService.getByElection(election.electionId),
        // Always re-fetch profile here so constituency is guaranteed fresh, not stale state
        voterProfileService.getProfile(),
      ])

      // If already voted (e.g. another tab submitted while this one was open)
      if (participationRes.success && participationRes.data?.hasVoted) {
        setAlreadyVotedInFlow(true)
        setEligibilityMap((prev) => ({ ...prev, [election.electionId]: 'voted' }))
        setVotedAtMap((prev) => ({
          ...prev,
          [election.electionId]: participationRes.data?.votedAt ?? null,
        }))
        return
      }

      if (!candidatesRes.success) {
        setCandidatesError(candidatesRes.message ?? 'Failed to load candidates.')
        return
      }

      // Resolve constituency: prefer fresh profile fetch, fall back to cached state
      const constituency =
        (profileRes.success && profileRes.data?.constituency) || voterConstituency

      if (!constituency) {
        setCandidatesError(
          'Could not determine your constituency. Please refresh the page and try again.',
        )
        return
      }

      // Update cached state if the fresh fetch succeeded
      if (profileRes.success && profileRes.data?.constituency) {
        setVoterConstituency(profileRes.data.constituency)
      }

      // Filter to voter's own constituency — never show cross-constituency candidates
      const all = candidatesRes.data ?? []
      const eligible = all.filter((c) => c.constituencyName === constituency)
      setCandidates(eligible)
    } catch {
      setCandidatesError('Failed to load candidates. Please try again.')
    } finally {
      setCandidatesLoading(false)
    }
  }, [voterConstituency])

  // ── Submit vote ─────────────────────────────────────────────────────────────
  const handleConfirmVote = useCallback(async () => {
    if (!selectedElection || selectedCandidateId === null) return
    setIsSubmitting(true)
    setSubmitError(null)
    try {
      const res = await voteService.castVote({
        electionId: selectedElection.electionId,
        candidateId: selectedCandidateId,
      })
      if (!res.success) {
        setSubmitError(res.message ?? 'Failed to cast vote. Please try again.')
        setShowConfirm(false)
        return
      }
      const winner = candidates.find((c) => c.candidateId === selectedCandidateId) ?? null
      setVotedCandidate(winner)
      setVoteSuccess(true)
      setShowConfirm(false)
      toast.success('Your vote has been cast!')
      // Update eligibility map so list shows "Voted" when returning
      setEligibilityMap((prev) => ({
        ...prev,
        [selectedElection.electionId]: 'voted',
      }))
      setVotedAtMap((prev) => ({
        ...prev,
        [selectedElection.electionId]: new Date().toISOString(),
      }))
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string; errorCode?: string } } }
      const errorCode = axiosErr.response?.data?.errorCode
      if (errorCode === 'ALREADY_VOTED') {
        setEligibilityMap((prev) => ({ ...prev, [selectedElection.electionId]: 'voted' }))
        setAlreadyVotedInFlow(true)
        setShowConfirm(false)
      } else {
        setSubmitError(
          axiosErr.response?.data?.message ?? 'Failed to cast vote. Please try again.',
        )
        setShowConfirm(false)
      }
    } finally {
      setIsSubmitting(false)
    }
  }, [selectedElection, selectedCandidateId, candidates])

  // ── Back to elections list ─────────────────────────────────────────────────
  const handleBack = useCallback(() => {
    setSelectedElection(null)
    setVoteSuccess(false)
    setAlreadyVotedInFlow(false)
    setVotedCandidate(null)
    setSelectedCandidateId(null)
    setSubmitError(null)
  }, [])

  // ── Derived ─────────────────────────────────────────────────────────────────
  const sortedElections = useMemo(
    () => [...elections].sort((a, b) => a.endTime.localeCompare(b.endTime)),
    [elections],
  )

  const eligibleCount = useMemo(
    () => Object.values(eligibilityMap).filter((s) => s === 'eligible').length,
    [eligibilityMap],
  )

  const selectedCandidate = useMemo(
    () => candidates.find((c) => c.candidateId === selectedCandidateId) ?? null,
    [candidates, selectedCandidateId],
  )

  // ── Render: vote flow ───────────────────────────────────────────────────────
  if (selectedElection) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">

        {/* Back button + election title */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            aria-label="Back to elections"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-slate-900">
              {selectedElection.electionName}
            </h2>
            <p className="text-xs text-slate-400">Select a candidate to vote</p>
          </div>
        </div>

        {/* Success state */}
        {voteSuccess && votedCandidate && (
          <VoteSuccess
            electionName={selectedElection.electionName}
            candidateName={votedCandidate.candidateName}
            partyName={votedCandidate.partyName}
            onBack={handleBack}
          />
        )}

        {/* Already voted (detected on flow entry or via ALREADY_VOTED error) */}
        {!voteSuccess && alreadyVotedInFlow && (
          <Card padding="none" className="overflow-hidden">
            <div className="flex flex-col items-center gap-5 px-8 py-14 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100">
                <CheckCircle2 className="h-9 w-9 text-indigo-600" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">Already Voted</h2>
                <p className="mt-2 text-sm text-slate-500">
                  You have already cast your vote in{' '}
                  <span className="font-semibold text-slate-700">{selectedElection.electionName}</span>.
                  Your vote has been recorded and cannot be changed.
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={handleBack}>
                ← Back to Elections
              </Button>
            </div>
          </Card>
        )}

        {/* Candidate loading */}
        {!voteSuccess && !alreadyVotedInFlow && candidatesLoading && (
          <Card padding="md">
            <div className="flex items-center justify-center py-10">
              <Spinner size="sm" />
            </div>
          </Card>
        )}

        {/* Candidate fetch error */}
        {!voteSuccess && !alreadyVotedInFlow && !candidatesLoading && candidatesError && (
          <div className="rounded-xl border border-red-100 bg-red-50 px-5 py-4">
            <ErrorBanner message={candidatesError} onDismiss={() => setCandidatesError(null)} />
            <div className="mt-3">
              <Button variant="secondary" size="sm" onClick={() => void handleVoteClick(selectedElection)}>
                Retry
              </Button>
            </div>
          </div>
        )}

        {/* No candidates */}
        {!voteSuccess && !alreadyVotedInFlow && !candidatesLoading && !candidatesError && candidates.length === 0 && (
          <Card padding="md">
            <EmptyState
              icon={<User className="h-12 w-12" aria-hidden="true" />}
              title="No candidates found"
              description="No candidates are registered for this election in your constituency."
            />
          </Card>
        )}

        {/* Candidate list */}
        {!voteSuccess && !alreadyVotedInFlow && !candidatesLoading && !candidatesError && candidates.length > 0 && (
          <>
            <Card padding="none" className="overflow-hidden">
              <div className="border-b border-slate-100 px-6 py-4">
                <p className="text-xs text-slate-400">
                  {candidates.length} candidate{candidates.length !== 1 ? 's' : ''} — select one to proceed
                </p>
              </div>
              <div className="space-y-3 p-4">
                {candidates.map((candidate) => (
                  <CandidateCard
                    key={candidate.candidateId}
                    candidate={candidate}
                    selected={selectedCandidateId === candidate.candidateId}
                    onSelect={setSelectedCandidateId}
                  />
                ))}
              </div>
            </Card>

            {/* Submit error */}
            {submitError && (
              <div className="rounded-xl border border-red-100 bg-red-50 px-5 py-3">
                <ErrorBanner message={submitError} onDismiss={() => setSubmitError(null)} />
              </div>
            )}

            {/* Confirm & Vote button */}
            <div className="flex justify-end">
              <Button
                variant="primary"
                disabled={selectedCandidateId === null}
                onClick={() => setShowConfirm(true)}
              >
                Confirm & Vote →
              </Button>
            </div>
          </>
        )}

        {/* Confirmation dialog */}
        {selectedCandidate && (
          <ConfirmDialog
            open={showConfirm}
            variant="primary"
            title="Confirm Your Vote"
            description={`You are about to vote for ${selectedCandidate.candidateName} (${selectedCandidate.partyName}) in "${selectedElection.electionName}". This action cannot be undone.`}
            confirmLabel="Cast My Vote"
            cancelLabel="Go Back"
            loading={isSubmitting}
            onConfirm={() => void handleConfirmVote()}
            onCancel={() => setShowConfirm(false)}
          />
        )}
      </div>
    )
  }

  // ── Render: elections list ──────────────────────────────────────────────────
  return (
    <div className="mx-auto max-w-3xl space-y-6">

      {/* Error banner */}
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

      {/* Summary strip */}
      {!isLoading && !fetchError && elections.length > 0 && (
        <div className="flex flex-wrap gap-4 rounded-xl border border-slate-100 bg-white px-5 py-3 shadow-sm">
          <div className="text-sm text-slate-500">
            <span className="font-semibold text-slate-800">{elections.length}</span>
            {' '}active election{elections.length !== 1 ? 's' : ''}
          </div>
          <div className="text-sm text-slate-500">
            <span className="font-semibold text-emerald-600">{eligibleCount}</span>
            {' '}you can vote in
          </div>
          <div className="text-sm text-slate-500">
            <span className="font-semibold text-indigo-600">
              {Object.values(eligibilityMap).filter((s) => s === 'voted').length}
            </span>
            {' '}already voted
          </div>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <Card padding="md">
          <div className="flex items-center justify-center py-10">
            <Spinner size="sm" />
          </div>
        </Card>
      )}

      {/* Empty */}
      {!isLoading && !fetchError && elections.length === 0 && (
        <Card padding="md">
          <EmptyState
            icon={<Vote className="h-12 w-12" aria-hidden="true" />}
            title="No active elections"
            description="There are no elections open for voting right now. Check back later or view published results."
          />
        </Card>
      )}

      {/* Election list */}
      {!isLoading && !fetchError && sortedElections.length > 0 && (
        <div className="space-y-4" role="list" aria-label="Available elections">
          {sortedElections.map((election) => (
            <div key={election.electionId} role="listitem">
              <ElectionCard
                election={election}
                eligibility={eligibilityMap[election.electionId] ?? 'eligible'}
                votedAt={votedAtMap[election.electionId] ?? null}
                onVote={handleVoteClick}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
