package com.voting.service;

import com.voting.dto.request.CreateCandidateRequest;
import com.voting.dto.response.CandidateCreatedResponse;
import com.voting.dto.response.CandidateResponse;
import com.voting.entity.Candidate;
import com.voting.enums.ElectionStatus;
import com.voting.exception.CandidateHasVotesException;
import com.voting.exception.CandidateNotFoundException;
import com.voting.exception.ConstituencyNotFoundException;
import com.voting.exception.DuplicateCandidateException;
import com.voting.exception.ElectionNotFoundException;
import com.voting.exception.InvalidElectionStatusException;
import com.voting.repository.CandidateRepository;
import com.voting.repository.ConstituencyRepository;
import com.voting.repository.ElectionRepository;
import com.voting.repository.VoteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CandidateService {

    private final ElectionRepository electionRepository;
    private final ConstituencyRepository constituencyRepository;
    private final CandidateRepository candidateRepository;
    private final VoteRepository voteRepository;

    public CandidateService(ElectionRepository electionRepository,
                            ConstituencyRepository constituencyRepository,
                            CandidateRepository candidateRepository,
                            VoteRepository voteRepository) {
        this.electionRepository = electionRepository;
        this.constituencyRepository = constituencyRepository;
        this.candidateRepository = candidateRepository;
        this.voteRepository = voteRepository;
    }

    @Transactional
    public CandidateCreatedResponse addCandidate(CreateCandidateRequest request) {
        var election = electionRepository.findById(request.getElectionId())
                .orElseThrow(() -> new ElectionNotFoundException(
                        "Election not found: " + request.getElectionId()));

        if (election.getStatus() == ElectionStatus.PUBLISHED) {
            throw new InvalidElectionStatusException(
                    "Cannot add candidates to an election with status PUBLISHED");
        }

        var constituency = constituencyRepository.findById(request.getConstituencyId())
                .orElseThrow(() -> new ConstituencyNotFoundException(
                        "Constituency not found: " + request.getConstituencyId()));

        String candidateName = request.getCandidateName().trim();

        if (candidateRepository
                .existsByCandidateNameIgnoreCaseAndConstituency_ConstituencyIdAndElection_ElectionId(
                        candidateName,
                        constituency.getConstituencyId(),
                        election.getElectionId())) {
            throw new DuplicateCandidateException(
                    "Candidate already exists in this constituency for the given election");
        }

        String partyName = request.getPartyName().trim();

        Candidate saved = candidateRepository.save(Candidate.builder()
                .candidateName(candidateName)
                .partyName(partyName)
                .election(election)
                .constituency(constituency)
                .build());

        return CandidateCreatedResponse.builder()
                .candidateId(saved.getCandidateId())
                .build();
    }

    @Transactional(readOnly = true)
    public List<CandidateResponse> getAllCandidates() {
        return candidateRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CandidateResponse> getCandidates(Long electionId) {
        electionRepository.findById(electionId)
                .orElseThrow(() -> new ElectionNotFoundException(
                        "Election not found: " + electionId));

        return candidateRepository.findByElection_ElectionId(electionId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public void deleteCandidate(Long candidateId) {
        var candidate = candidateRepository.findById(candidateId)
                .orElseThrow(() -> new CandidateNotFoundException(
                        "Candidate not found: " + candidateId));

        if (candidate.getElection().getStatus() == ElectionStatus.PUBLISHED) {
            throw new InvalidElectionStatusException(
                    "Cannot delete a candidate from a published election");
        }

        if (voteRepository.existsByCandidate_CandidateId(candidateId)) {
            throw new CandidateHasVotesException("Candidate has votes and cannot be deleted");
        }

        candidateRepository.delete(candidate);
    }

    private CandidateResponse toResponse(Candidate c) {
        return CandidateResponse.builder()
                .candidateId(c.getCandidateId())
                .candidateName(c.getCandidateName())
                .partyName(c.getPartyName())
                .constituencyId(c.getConstituency().getConstituencyId())
                .constituencyName(c.getConstituency().getConstituencyName())
                .electionId(c.getElection().getElectionId())
                .electionName(c.getElection().getElectionName())
                .electionStatus(c.getElection().getStatus().name())
                .createdAt(c.getCreatedAt())
                .build();
    }
}
