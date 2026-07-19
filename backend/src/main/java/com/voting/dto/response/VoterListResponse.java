package com.voting.dto.response;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VoterListResponse {

    private String voterId;
    private String fullName;
    private String email;
    private Long constituencyId;
    private String constituencyName;
    private boolean activated;
    private LocalDateTime createdAt;
}
