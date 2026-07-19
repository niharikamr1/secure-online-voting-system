package com.voting.controller;

import com.voting.dto.response.ApiResponse;
import com.voting.dto.response.ElectionResponse;
import com.voting.dto.response.ParticipationResponse;
import com.voting.dto.response.VoterProfileResponse;
import com.voting.service.ElectionService;
import com.voting.service.VoterService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/voter")
public class VoterController {

    private final VoterService voterService;
    private final ElectionService electionService;

    public VoterController(VoterService voterService, ElectionService electionService) {
        this.voterService = voterService;
        this.electionService = electionService;
    }

    @GetMapping("/profile")
    public ResponseEntity<ApiResponse<VoterProfileResponse>> getProfile(
            @AuthenticationPrincipal UserDetails userDetails) {
        VoterProfileResponse data = voterService.getProfile(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Profile retrieved successfully", data));
    }

    @GetMapping("/elections")
    public ResponseEntity<ApiResponse<List<ElectionResponse>>> getAvailableElections() {
        List<ElectionResponse> data = electionService.getVoterElections();
        return ResponseEntity.ok(ApiResponse.success("Elections retrieved successfully", data));
    }

    @GetMapping("/participation/{electionId}")
    public ResponseEntity<ApiResponse<ParticipationResponse>> getParticipationStatus(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long electionId) {
        ParticipationResponse data = voterService.getParticipationStatus(
                userDetails.getUsername(), electionId);
        return ResponseEntity.ok(ApiResponse.success("Participation status retrieved", data));
    }
}
