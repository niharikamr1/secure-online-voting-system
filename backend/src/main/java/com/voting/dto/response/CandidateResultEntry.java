package com.voting.dto.response;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CandidateResultEntry {

    private int rank;
    private Long candidateId;
    private String candidateName;
    private String partyName;
    private String constituencyName;
    private int voteCount;
}
