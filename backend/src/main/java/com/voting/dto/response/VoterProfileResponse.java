package com.voting.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
@AllArgsConstructor
public class VoterProfileResponse {

    private String voterId;
    private String fullName;
    private String email;
    private String constituency;

    @JsonProperty("isActivated")
    private boolean activated;

    private LocalDateTime registeredAt;
}
