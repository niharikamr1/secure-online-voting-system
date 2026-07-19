package com.voting.dto.response;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CandidateResponse {

    private Long candidateId;
    private String candidateName;
    private String partyName;
    private Long constituencyId;
    private String constituencyName;
    private Long electionId;
    private String electionName;
    private String electionStatus;
    private LocalDateTime createdAt;
}
