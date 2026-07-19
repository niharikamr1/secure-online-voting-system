package com.voting.controller;

import com.voting.dto.request.CreateCandidateRequest;
import com.voting.dto.request.CreateConstituencyRequest;
import com.voting.dto.request.CreateVoterRequest;
import com.voting.dto.response.ApiResponse;
import com.voting.dto.response.CandidateCreatedResponse;
import com.voting.dto.response.CandidateResponse;
import com.voting.dto.response.ConstituencyCreatedResponse;
import com.voting.dto.response.ConstituencyResponse;
import com.voting.dto.response.AuditLogResponse;
import com.voting.dto.response.ElectionResultResponse;
import com.voting.dto.response.VoterListResponse;

import java.util.List;
import com.voting.service.AuditService;
import com.voting.service.CandidateService;
import com.voting.service.ConstituencyService;
import com.voting.service.ResultService;
import com.voting.service.VoterService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

    private final ConstituencyService constituencyService;
    private final VoterService voterService;
    private final CandidateService candidateService;
    private final ResultService resultService;
    private final AuditService auditService;

    public AdminController(ConstituencyService constituencyService,
                           VoterService voterService,
                           CandidateService candidateService,
                           ResultService resultService,
                           AuditService auditService) {
        this.constituencyService = constituencyService;
        this.voterService = voterService;
        this.candidateService = candidateService;
        this.resultService = resultService;
        this.auditService = auditService;
    }

    @GetMapping("/constituencies")
    public ResponseEntity<ApiResponse<List<ConstituencyResponse>>> getAllConstituencies() {
        List<ConstituencyResponse> data = constituencyService.getAllConstituencies();
        return ResponseEntity.ok(ApiResponse.success("Constituencies retrieved successfully", data));
    }

    @PostMapping("/constituencies")
    public ResponseEntity<ApiResponse<ConstituencyCreatedResponse>> createConstituency(
            @Valid @RequestBody CreateConstituencyRequest request) {
        ConstituencyCreatedResponse data = constituencyService.createConstituency(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Constituency created successfully", data));
    }

    @GetMapping("/voters")
    public ResponseEntity<ApiResponse<List<VoterListResponse>>> getAllVoters() {
        List<VoterListResponse> data = voterService.getAllVoters();
        return ResponseEntity.ok(ApiResponse.success("Voters retrieved successfully", data));
    }

    @PostMapping("/voters")
    public ResponseEntity<ApiResponse<Void>> createVoter(
            @Valid @RequestBody CreateVoterRequest request) {
        voterService.createVoter(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Voter registered successfully"));
    }

    @GetMapping("/candidates")
    public ResponseEntity<ApiResponse<List<CandidateResponse>>> getAllCandidates() {
        List<CandidateResponse> data = candidateService.getAllCandidates();
        return ResponseEntity.ok(ApiResponse.success("Candidates retrieved successfully", data));
    }

    @PostMapping("/candidates")
    public ResponseEntity<ApiResponse<CandidateCreatedResponse>> addCandidate(
            @Valid @RequestBody CreateCandidateRequest request) {
        CandidateCreatedResponse data = candidateService.addCandidate(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Candidate added successfully", data));
    }

    @DeleteMapping("/candidates/{candidateId}")
    public ResponseEntity<ApiResponse<Void>> deleteCandidate(@PathVariable Long candidateId) {
        candidateService.deleteCandidate(candidateId);
        return ResponseEntity.ok(ApiResponse.success("Candidate deleted successfully"));
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<ApiResponse<List<AuditLogResponse>>> getAllAuditLogs() {
        List<AuditLogResponse> data = auditService.getAllAuditLogs();
        return ResponseEntity.ok(ApiResponse.success("Audit logs retrieved successfully", data));
    }

    @PostMapping("/results/publish/{electionId}")
    public ResponseEntity<ApiResponse<ElectionResultResponse>> publishResults(
            @PathVariable Long electionId,
            @AuthenticationPrincipal UserDetails userDetails) {
        ElectionResultResponse data = resultService.publishResults(
                electionId, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Results published successfully", data));
    }
}
