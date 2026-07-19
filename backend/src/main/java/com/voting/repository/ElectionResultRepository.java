package com.voting.repository;

import com.voting.entity.ElectionResult;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ElectionResultRepository extends JpaRepository<ElectionResult, Long> {

    List<ElectionResult> findByElection_ElectionIdOrderByRankAsc(Long electionId);
}
