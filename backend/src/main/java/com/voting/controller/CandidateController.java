package com.voting.controller;

import com.voting.dto.response.ApiResponse;
import com.voting.dto.response.CandidateResponse;
import com.voting.service.CandidateService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/candidates")
public class CandidateController {

    private final CandidateService candidateService;

    public CandidateController(CandidateService candidateService) {
        this.candidateService = candidateService;
    }

    @GetMapping("/{electionId}")
    public ResponseEntity<ApiResponse<List<CandidateResponse>>> getCandidates(
            @PathVariable Long electionId) {
        List<CandidateResponse> data = candidateService.getCandidates(electionId);
        return ResponseEntity.ok(ApiResponse.success("Candidates retrieved successfully", data));
    }
}
