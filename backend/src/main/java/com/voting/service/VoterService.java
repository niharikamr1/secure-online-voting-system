package com.voting.service;

import com.voting.dto.request.CreateVoterRequest;
import com.voting.dto.response.ParticipationResponse;
import com.voting.dto.response.VoterListResponse;
import com.voting.dto.response.VoterProfileResponse;
import java.util.List;
import com.voting.entity.Voter;
import com.voting.entity.VoterElectionParticipation;
import com.voting.enums.ElectionStatus;
import com.voting.exception.ConstituencyNotFoundException;
import com.voting.exception.DuplicateAadhaarException;
import com.voting.exception.DuplicateEmailException;
import com.voting.exception.DuplicateVoterIdException;
import com.voting.exception.ElectionNotFoundException;
import com.voting.exception.ParticipationRecordNotFoundException;
import com.voting.exception.VoterNotFoundException;
import com.voting.repository.ConstituencyRepository;
import com.voting.repository.ElectionRepository;
import com.voting.repository.VoterElectionParticipationRepository;
import com.voting.repository.VoterRepository;
import com.voting.util.AadhaarHashUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VoterService {

    private final VoterRepository voterRepository;
    private final ElectionRepository electionRepository;
    private final VoterElectionParticipationRepository participationRepository;
    private final ConstituencyRepository constituencyRepository;
    private final String aadhaarSalt;

    public VoterService(VoterRepository voterRepository,
                        ElectionRepository electionRepository,
                        VoterElectionParticipationRepository participationRepository,
                        ConstituencyRepository constituencyRepository,
                        @Value("${app.aadhaar.salt}") String aadhaarSalt) {
        this.voterRepository = voterRepository;
        this.electionRepository = electionRepository;
        this.participationRepository = participationRepository;
        this.constituencyRepository = constituencyRepository;
        this.aadhaarSalt = aadhaarSalt;
    }

    @Transactional(readOnly = true)
    public List<VoterListResponse> getAllVoters() {
        return voterRepository.findAll().stream()
                .map(v -> VoterListResponse.builder()
                        .voterId(v.getVoterId())
                        .fullName(v.getFullName())
                        .email(v.getEmail())
                        .constituencyId(v.getConstituency().getConstituencyId())
                        .constituencyName(v.getConstituency().getConstituencyName())
                        .activated(v.isActivated())
                        .createdAt(v.getCreatedAt())
                        .build())
                .toList();
    }

    @Transactional(readOnly = true)
    public VoterProfileResponse getProfile(String voterId) {
        var voter = voterRepository.findById(voterId)
                .orElseThrow(() -> new VoterNotFoundException(
                        "Voter not found: " + voterId));

        return VoterProfileResponse.builder()
                .voterId(voter.getVoterId())
                .fullName(voter.getFullName())
                .email(voter.getEmail())
                .constituency(voter.getConstituency().getConstituencyName())
                .activated(voter.isActivated())
                .registeredAt(voter.getCreatedAt())
                .build();
    }

    @Transactional
    public ParticipationResponse getParticipationStatus(String voterId, Long electionId) {
        var election = electionRepository.findById(electionId)
                .orElseThrow(() -> new ElectionNotFoundException(
                        "Election not found: " + electionId));

        var participation = participationRepository
                .findByVoter_VoterIdAndElection_ElectionId(voterId, electionId)
                .orElse(null);

        if (participation == null) {
            // Voter activated after this election opened — auto-enroll so they can vote
            if (election.getStatus() == ElectionStatus.ACTIVE) {
                var voter = voterRepository.findById(voterId)
                        .orElseThrow(() -> new VoterNotFoundException(
                                "Voter not found: " + voterId));
                participation = participationRepository.save(
                        VoterElectionParticipation.builder()
                                .voter(voter)
                                .election(election)
                                .voted(false)
                                .votedAt(null)
                                .build());
            } else {
                throw new ParticipationRecordNotFoundException(
                        "Participation record not found for voter " + voterId
                        + " in election " + electionId);
            }
        }

        return ParticipationResponse.builder()
                .electionId(participation.getElection().getElectionId())
                .hasVoted(participation.isVoted())
                .votedAt(participation.getVotedAt())
                .build();
    }

    @Transactional
    public void createVoter(CreateVoterRequest request) {
        // voter_id is a manually assigned key, so save() would silently UPDATE an existing voter
        if (voterRepository.existsById(request.getVoterId())) {
            throw new DuplicateVoterIdException("Voter ID already registered: " + request.getVoterId());
        }

        var constituency = constituencyRepository.findById(request.getConstituencyId())
                .orElseThrow(() -> new ConstituencyNotFoundException(
                        "Constituency not found: " + request.getConstituencyId()));

        if (voterRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateEmailException("Email already registered");
        }

        String aadhaarHash = AadhaarHashUtil.hash(request.getAadhaarNumber(), aadhaarSalt);
        if (voterRepository.existsByAadhaarHash(aadhaarHash)) {
            throw new DuplicateAadhaarException("Aadhaar already registered");
        }

        Voter voter = Voter.builder()
                .voterId(request.getVoterId())
                .aadhaarHash(aadhaarHash)
                .fullName(request.getFullName())
                .email(request.getEmail())
                .constituency(constituency)
                .activated(false)
                .failedLoginAttempts(0)
                .build();

        voterRepository.save(voter);
    }
}
