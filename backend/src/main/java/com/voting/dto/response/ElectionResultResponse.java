package com.voting.dto.response;

import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ElectionResultResponse {

    private Long electionId;
    private String electionName;
    private String status;
    private LocalDateTime publishedAt;
    private List<CandidateResultEntry> results;
}
