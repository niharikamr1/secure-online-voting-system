package com.voting.service;

import com.voting.dto.request.CreateElectionRequest;
import com.voting.dto.response.ElectionCreatedResponse;
import com.voting.dto.response.ElectionResponse;
import com.voting.entity.AuditLog;
import com.voting.entity.Election;
import com.voting.entity.VoterElectionParticipation;
import com.voting.enums.ElectionStatus;
import com.voting.exception.DuplicateElectionException;
import com.voting.exception.ElectionNotFoundException;
import com.voting.exception.InvalidDateRangeException;
import com.voting.exception.InvalidElectionStatusException;
import com.voting.repository.AuditLogRepository;
import com.voting.repository.ElectionRepository;
import com.voting.repository.VoterElectionParticipationRepository;
import com.voting.repository.VoterRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class ElectionService {

    private final ElectionRepository electionRepository;
    private final AuditLogRepository auditLogRepository;
    private final VoterRepository voterRepository;
    private final VoterElectionParticipationRepository participationRepository;

    public ElectionService(ElectionRepository electionRepository,
                           AuditLogRepository auditLogRepository,
                           VoterRepository voterRepository,
                           VoterElectionParticipationRepository participationRepository) {
        this.electionRepository = electionRepository;
        this.auditLogRepository = auditLogRepository;
        this.voterRepository = voterRepository;
        this.participationRepository = participationRepository;
    }

    @Transactional
    public ElectionCreatedResponse createElection(CreateElectionRequest request, String adminId) {
        if (!request.getStartTime().isBefore(request.getEndTime())) {
            throw new InvalidDateRangeException("startTime must be before endTime");
        }

        String electionName = request.getElectionName().trim();

        if (electionRepository.existsByElectionNameIgnoreCase(electionName)) {
            throw new DuplicateElectionException(
                    "Election with this name already exists");
        }

        Election election = Election.builder()
                .electionName(electionName)
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .status(ElectionStatus.DRAFT)
                .build();

        Election saved = electionRepository.save(election);

        auditLogRepository.save(AuditLog.builder()
                .actorType("ADMIN")
                .actorId(adminId)
                .action("ELECTION_CREATED")
                .ipAddress(null)
                .build());

        return ElectionCreatedResponse.builder()
                .electionId(saved.getElectionId())
                .status(saved.getStatus().name())
                .build();
    }

    @Transactional
    public void openElection(Long electionId, String adminId) {
        Election election = electionRepository.findById(electionId)
                .orElseThrow(() -> new ElectionNotFoundException(
                        "Election not found: " + electionId));

        if (election.getStatus() != ElectionStatus.DRAFT) {
            throw new InvalidElectionStatusException(
                    "Election must be in DRAFT status to open");
        }

        List<VoterElectionParticipation> records = voterRepository.findByActivatedTrue()
                .stream()
                .map(voter -> VoterElectionParticipation.builder()
                        .voter(voter)
                        .election(election)
                        .voted(false)
                        .votedAt(null)
                        .build())
                .collect(Collectors.toList());

        participationRepository.saveAll(records);

        election.setStatus(ElectionStatus.ACTIVE);
        electionRepository.save(election);

        auditLogRepository.save(AuditLog.builder()
                .actorType("ADMIN")
                .actorId(adminId)
                .action("ELECTION_OPENED")
                .ipAddress(null)
                .build());
    }

    @Transactional(readOnly = true)
    public List<ElectionResponse> getAllElections() {
        return electionRepository.findAll().stream()
                .map(e -> ElectionResponse.builder()
                        .electionId(e.getElectionId())
                        .electionName(e.getElectionName())
                        .status(e.getStatus().name())
                        .startTime(e.getStartTime())
                        .endTime(e.getEndTime())
                        .createdAt(e.getCreatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ElectionResponse> getVoterElections() {
        return electionRepository.findAll().stream()
                .filter(e -> e.getStatus() == ElectionStatus.ACTIVE
                          || e.getStatus() == ElectionStatus.PUBLISHED)
                .map(e -> ElectionResponse.builder()
                        .electionId(e.getElectionId())
                        .electionName(e.getElectionName())
                        .status(e.getStatus().name())
                        .startTime(e.getStartTime())
                        .endTime(e.getEndTime())
                        .createdAt(e.getCreatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    @Transactional
    public void closeElection(Long electionId, String adminId) {
        Election election = electionRepository.findById(electionId)
                .orElseThrow(() -> new ElectionNotFoundException(
                        "Election not found: " + electionId));

        if (election.getStatus() != ElectionStatus.ACTIVE) {
            throw new InvalidElectionStatusException(
                    "Election must be in ACTIVE status to close");
        }

        election.setStatus(ElectionStatus.CLOSED);
        electionRepository.save(election);

        auditLogRepository.save(AuditLog.builder()
                .actorType("ADMIN")
                .actorId(adminId)
                .action("ELECTION_CLOSED")
                .ipAddress(null)
                .build());
    }
}
