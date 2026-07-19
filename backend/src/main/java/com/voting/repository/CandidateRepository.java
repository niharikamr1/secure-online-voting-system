package com.voting.repository;

import com.voting.entity.Candidate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CandidateRepository extends JpaRepository<Candidate, Long> {

    boolean existsByElection_ElectionId(Long electionId);

    List<Candidate> findByElection_ElectionId(Long electionId);

    List<Candidate> findByElection_ElectionIdAndConstituency_ConstituencyId(
            Long electionId, Long constituencyId);

    boolean existsByCandidateNameIgnoreCaseAndConstituency_ConstituencyIdAndElection_ElectionId(
            String candidateName, Long constituencyId, Long electionId);
}
