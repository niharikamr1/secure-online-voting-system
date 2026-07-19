package com.voting.repository;

import com.voting.entity.VoterElectionParticipation;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.Optional;

public interface VoterElectionParticipationRepository extends JpaRepository<VoterElectionParticipation, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<VoterElectionParticipation> findByVoter_VoterIdAndElection_ElectionId(
            String voterId, Long electionId);

    long countByElection_ElectionId(Long electionId);
}
