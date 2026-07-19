package com.voting.repository;

import com.voting.entity.Election;
import com.voting.enums.ElectionStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ElectionRepository extends JpaRepository<Election, Long> {

    boolean existsByElectionNameIgnoreCase(String electionName);

    List<Election> findByStatus(ElectionStatus status);
}
