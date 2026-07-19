package com.voting.controller;

import com.voting.dto.request.CreateElectionRequest;
import com.voting.dto.response.ApiResponse;
import com.voting.dto.response.ElectionCreatedResponse;
import com.voting.dto.response.ElectionResponse;
import com.voting.service.ElectionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/elections")
public class ElectionController {

    private final ElectionService electionService;

    public ElectionController(ElectionService electionService) {
        this.electionService = electionService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ElectionResponse>>> getAllElections() {
        List<ElectionResponse> data = electionService.getAllElections();
        return ResponseEntity.ok(ApiResponse.success("Elections retrieved successfully", data));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ElectionCreatedResponse>> createElection(
            @Valid @RequestBody CreateElectionRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        ElectionCreatedResponse data = electionService.createElection(
                request, userDetails.getUsername());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Election created successfully", data));
    }

    @PostMapping("/{electionId}/open")
    public ResponseEntity<ApiResponse<Void>> openElection(
            @PathVariable Long electionId,
            @AuthenticationPrincipal UserDetails userDetails) {
        electionService.openElection(electionId, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Election opened successfully"));
    }

    @PostMapping("/{electionId}/close")
    public ResponseEntity<ApiResponse<Void>> closeElection(
            @PathVariable Long electionId,
            @AuthenticationPrincipal UserDetails userDetails) {
        electionService.closeElection(electionId, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Election closed successfully"));
    }
}
