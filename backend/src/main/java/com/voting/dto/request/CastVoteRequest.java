package com.voting.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CastVoteRequest {

    @NotNull
    private Long electionId;

    @NotNull
    private Long candidateId;
}
