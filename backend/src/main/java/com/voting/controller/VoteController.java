package com.voting.controller;

import com.voting.dto.request.CastVoteRequest;
import com.voting.dto.response.ApiResponse;
import com.voting.service.VoteService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/votes")
public class VoteController {

    private final VoteService voteService;

    public VoteController(VoteService voteService) {
        this.voteService = voteService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Void>> castVote(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody CastVoteRequest request) {
        String voterId = userDetails.getUsername();
        voteService.castVote(voterId, request);
        return ResponseEntity.ok(ApiResponse.success("Vote cast successfully", null));
    }
}
