package com.voting.dto.response;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ElectionCreatedResponse {

    private Long electionId;
    private String status;
}
