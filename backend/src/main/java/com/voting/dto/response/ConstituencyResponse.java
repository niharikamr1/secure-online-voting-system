package com.voting.dto.response;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ConstituencyResponse {

    private Long constituencyId;
    private String constituencyName;
    private String state;
    private LocalDateTime createdAt;
}
