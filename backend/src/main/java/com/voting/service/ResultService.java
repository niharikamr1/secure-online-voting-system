package com.voting.service;

import com.voting.dto.response.CandidateResultEntry;
import com.voting.dto.response.ElectionResultResponse;
import com.voting.entity.AuditLog;
import com.voting.entity.Candidate;
import com.voting.entity.Election;
import com.voting.entity.ElectionResult;
import com.voting.enums.ElectionStatus;
import com.voting.exception.ElectionNotFoundException;
import com.voting.exception.InvalidElectionStatusException;
import com.voting.exception.NoCandidatesFoundException;
import com.voting.exception.ResultsNotPublishedException;
import com.voting.repository.AuditLogRepository;
import com.voting.repository.CandidateRepository;
import com.voting.repository.ElectionRepository;
import com.voting.repository.ElectionResultRepository;
import com.voting.repository.VoteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ResultService {

    private final ElectionRepository electionRepository;
    private final CandidateRepository candidateRepository;
    private final VoteRepository voteRepository;
    private final ElectionResultRepository electionResultRepository;
    private final AuditLogRepository auditLogRepository;

    public ResultService(ElectionRepository electionRepository,
                         CandidateRepository candidateRepository,
                         VoteRepository voteRepository,
                         ElectionResultRepository electionResultRepository,
                         AuditLogRepository auditLogRepository) {
        this.electionRepository = electionRepository;
        this.candidateRepository = candidateRepository;
        this.voteRepository = voteRepository;
        this.electionResultRepository = electionResultRepository;
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public ElectionResultResponse publishResults(Long electionId, String adminId) {
        Election election = electionRepository.findById(electionId)
                .orElseThrow(() -> new ElectionNotFoundException(
                        "Election not found: " + electionId));

        if (election.getStatus() != ElectionStatus.CLOSED) {
            throw new InvalidElectionStatusException(
                    "Election must be in CLOSED status to publish results");
        }

        if (!candidateRepository.existsByElection_ElectionId(electionId)) {
            throw new NoCandidatesFoundException(
                    "Cannot publish results because no candidates exist for this election.");
        }

        Map<Long, Integer> voteCountMap = new HashMap<>();
        for (Object[] row : voteRepository.countVotesPerCandidateByElection(electionId)) {
            voteCountMap.put((Long) row[0], ((Long) row[1]).intValue());
        }

        List<Candidate> candidates = candidateRepository.findByElection_ElectionId(electionId);
        candidates.sort((a, b) -> {
            int countA = voteCountMap.getOrDefault(a.getCandidateId(), 0);
            int countB = voteCountMap.getOrDefault(b.getCandidateId(), 0);
            if (countB != countA) {
                return countB - countA;
            }
            return Long.compare(a.getCandidateId(), b.getCandidateId());
        });

        List<ElectionResult> electionResults = new ArrayList<>();
        List<CandidateResultEntry> resultEntries = new ArrayList<>();

        for (int i = 0; i < candidates.size(); i++) {
            Candidate candidate = candidates.get(i);
            int voteCount = voteCountMap.getOrDefault(candidate.getCandidateId(), 0);
            int rank = i + 1;

            electionResults.add(ElectionResult.builder()
                    .election(election)
                    .candidate(candidate)
                    .voteCount(voteCount)
                    .rank(rank)
                    .build());

            resultEntries.add(CandidateResultEntry.builder()
                    .rank(rank)
                    .candidateId(candidate.getCandidateId())
                    .candidateName(candidate.getCandidateName())
                    .partyName(candidate.getPartyName())
                    .constituencyName(candidate.getConstituency().getConstituencyName())
                    .voteCount(voteCount)
                    .build());
        }

        electionResultRepository.saveAll(electionResults);

        election.setStatus(ElectionStatus.PUBLISHED);
        electionRepository.save(election);

        auditLogRepository.save(AuditLog.builder()
                .actorType("ADMIN")
                .actorId(adminId)
                .action("RESULTS_PUBLISHED")
                .ipAddress(null)
                .build());

        return ElectionResultResponse.builder()
                .electionId(election.getElectionId())
                .electionName(election.getElectionName())
                .status(ElectionStatus.PUBLISHED.name())
                .results(resultEntries)
                .build();
    }

    @Transactional(readOnly = true)
    public ElectionResultResponse getResults(Long electionId) {

        // 1. Election exists
        Election election = electionRepository.findById(electionId)
                .orElseThrow(() -> new ElectionNotFoundException(
                        "Election not found: " + electionId));

        // 2. Election status == PUBLISHED
        if (election.getStatus() != ElectionStatus.PUBLISHED) {
            throw new ResultsNotPublishedException(
                    "Results are not published for election: " + electionId);
        }

        // 3. Fetch results ordered by rank ASC
        List<ElectionResult> results =
                electionResultRepository.findByElection_ElectionIdOrderByRankAsc(electionId);

        List<CandidateResultEntry> entries = results.stream()
                .map(result -> CandidateResultEntry.builder()
                        .rank(result.getRank())
                        .candidateId(result.getCandidate().getCandidateId())
                        .candidateName(result.getCandidate().getCandidateName())
                        .partyName(result.getCandidate().getPartyName())
                        .constituencyName(result.getCandidate().getConstituency().getConstituencyName())
                        .voteCount(result.getVoteCount())
                        .build())
                .toList();

        return ElectionResultResponse.builder()
                .electionId(election.getElectionId())
                .electionName(election.getElectionName())
                .status(election.getStatus().name())
                .publishedAt(results.isEmpty() ? null : results.get(0).getPublishedAt())
                .results(entries)
                .build();
    }
}
