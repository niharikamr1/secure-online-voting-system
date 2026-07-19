package com.voting.repository;

import com.voting.entity.Constituency;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConstituencyRepository extends JpaRepository<Constituency, Long> {

    boolean existsByConstituencyNameIgnoreCase(String constituencyName);

    boolean existsByConstituencyNameIgnoreCaseAndStateIgnoreCase(String constituencyName, String state);
}
