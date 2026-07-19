package com.voting.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
@AllArgsConstructor
public class ParticipationResponse {

    private Long electionId;
    private boolean hasVoted;
    private LocalDateTime votedAt;
}
