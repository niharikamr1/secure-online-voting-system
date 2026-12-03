package com.voting.repository;

import com.voting.entity.Vote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface VoteRepository extends JpaRepository<Vote, Long> {

    long countByElection_ElectionId(Long electionId);

    boolean existsByCandidate_CandidateId(Long candidateId);

    @Query("SELECT v.candidate.candidateId, COUNT(v) FROM Vote v " +
           "WHERE v.election.electionId = :electionId " +
           "GROUP BY v.candidate.candidateId")
    List<Object[]> countVotesPerCandidateByElection(@Param("electionId") Long electionId);
}
