package com.voting.controller;

import com.voting.dto.response.ApiResponse;
import com.voting.dto.response.ElectionResultResponse;
import com.voting.service.ResultService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/results")
public class ResultController {

    private final ResultService resultService;

    public ResultController(ResultService resultService) {
        this.resultService = resultService;
    }

    @GetMapping("/{electionId}")
    public ResponseEntity<ApiResponse<ElectionResultResponse>> getResults(
            @PathVariable Long electionId) {
        ElectionResultResponse data = resultService.getResults(electionId);
        return ResponseEntity.ok(ApiResponse.success("Results retrieved successfully", data));
    }
}
