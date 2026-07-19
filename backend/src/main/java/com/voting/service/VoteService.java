package com.voting.service;

import com.voting.dto.request.CastVoteRequest;
import com.voting.entity.AuditLog;
import com.voting.entity.Vote;
import com.voting.enums.ElectionStatus;
import com.voting.exception.AlreadyVotedException;
import com.voting.exception.CandidateNotFoundException;
import com.voting.exception.ElectionNotFoundException;
import com.voting.exception.InvalidConstituencyCandidateException;
import com.voting.exception.InvalidElectionStatusException;
import com.voting.exception.ParticipationRecordNotFoundException;
import com.voting.exception.VoterNotFoundException;
import com.voting.repository.AuditLogRepository;
import com.voting.repository.CandidateRepository;
import com.voting.repository.ElectionRepository;
import com.voting.repository.VoteRepository;
import com.voting.repository.VoterElectionParticipationRepository;
import com.voting.repository.VoterRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class VoteService {

    private final ElectionRepository electionRepository;
    private final CandidateRepository candidateRepository;
    private final VoterRepository voterRepository;
    private final VoterElectionParticipationRepository participationRepository;
    private final VoteRepository voteRepository;
    private final AuditLogRepository auditLogRepository;

    public VoteService(ElectionRepository electionRepository,
                       CandidateRepository candidateRepository,
                       VoterRepository voterRepository,
                       VoterElectionParticipationRepository participationRepository,
                       VoteRepository voteRepository,
                       AuditLogRepository auditLogRepository) {
        this.electionRepository = electionRepository;
        this.candidateRepository = candidateRepository;
        this.voterRepository = voterRepository;
        this.participationRepository = participationRepository;
        this.voteRepository = voteRepository;
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void castVote(String voterId, CastVoteRequest request) {

        // 1. Election exists
        var election = electionRepository.findById(request.getElectionId())
                .orElseThrow(() -> new ElectionNotFoundException(
                        "Election not found: " + request.getElectionId()));

        // 2. Election status == ACTIVE
        if (election.getStatus() != ElectionStatus.ACTIVE) {
            throw new InvalidElectionStatusException(
                    "Election is not active: " + request.getElectionId());
        }

        // 3. Candidate exists
        var candidate = candidateRepository.findById(request.getCandidateId())
                .orElseThrow(() -> new CandidateNotFoundException(
                        "Candidate not found: " + request.getCandidateId()));

        // 4. Candidate belongs to election
        if (!candidate.getElection().getElectionId().equals(election.getElectionId())) {
            throw new CandidateNotFoundException(
                    "Candidate does not belong to election: " + request.getCandidateId());
        }

        // 5. Voter exists
        var voter = voterRepository.findById(voterId)
                .orElseThrow(() -> new VoterNotFoundException(
                        "Voter not found: " + voterId));

        // 6. Candidate constituency matches voter constituency
        if (!candidate.getConstituency().getConstituencyId()
                .equals(voter.getConstituency().getConstituencyId())) {
            throw new InvalidConstituencyCandidateException(
                    "Candidate does not belong to voter's constituency");
        }

        // 7. Participation record exists — SELECT FOR UPDATE via @Lock
        var participation = participationRepository
                .findByVoter_VoterIdAndElection_ElectionId(voterId, request.getElectionId())
                .orElseThrow(() -> new ParticipationRecordNotFoundException(
                        "No participation record found for voter: " + voterId));

        // 8. Participation.hasVoted == false
        if (participation.isVoted()) {
            throw new AlreadyVotedException("Voter has already voted in this election");
        }

        // Persist Vote — no voter reference stored; anonymity preserved
        voteRepository.save(Vote.builder()
                .election(election)
                .candidate(candidate)
                .constituency(voter.getConstituency())
                .build());

        // Update participation record
        participation.setVoted(true);
        participation.setVotedAt(LocalDateTime.now());
        participationRepository.save(participation);

        // Audit
        auditLogRepository.save(AuditLog.builder()
                .actorType("VOTER")
                .actorId(voterId)
                .action("VOTE_CAST")
                .ipAddress(null)
                .build());
    }
}
