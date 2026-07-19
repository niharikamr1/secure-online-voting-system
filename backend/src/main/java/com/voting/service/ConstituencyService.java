package com.voting.service;

import com.voting.dto.request.CreateConstituencyRequest;
import com.voting.dto.response.ConstituencyCreatedResponse;
import com.voting.dto.response.ConstituencyResponse;
import com.voting.entity.Constituency;
import com.voting.exception.DuplicateConstituencyException;
import com.voting.repository.ConstituencyRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class ConstituencyService {

    private final ConstituencyRepository constituencyRepository;

    public ConstituencyService(ConstituencyRepository constituencyRepository) {
        this.constituencyRepository = constituencyRepository;
    }

    @Transactional(readOnly = true)
    public List<ConstituencyResponse> getAllConstituencies() {
        return constituencyRepository.findAll().stream()
                .map(c -> ConstituencyResponse.builder()
                        .constituencyId(c.getConstituencyId())
                        .constituencyName(c.getConstituencyName())
                        .state(c.getState())
                        .createdAt(c.getCreatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    @Transactional
    public ConstituencyCreatedResponse createConstituency(CreateConstituencyRequest request) {
        if (constituencyRepository.existsByConstituencyNameIgnoreCase(
                request.getConstituencyName())) {
            throw new DuplicateConstituencyException(
                    "Constituency already exists");
        }

        Constituency constituency = Constituency.builder()
                .constituencyName(request.getConstituencyName())
                .state(request.getState())
                .build();

        Constituency saved = constituencyRepository.save(constituency);

        return ConstituencyCreatedResponse.builder()
                .constituencyId(saved.getConstituencyId())
                .build();
    }
}
