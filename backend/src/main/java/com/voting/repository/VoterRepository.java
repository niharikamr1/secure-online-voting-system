package com.voting.repository;

import com.voting.entity.Voter;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VoterRepository extends JpaRepository<Voter, String> {

    List<Voter> findByActivatedTrue();

    boolean existsByEmail(String email);

    boolean existsByAadhaarHash(String aadhaarHash);
}
