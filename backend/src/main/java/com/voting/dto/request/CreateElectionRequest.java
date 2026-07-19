package com.voting.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateElectionRequest {

    @NotBlank
    @Size(max = 255, message = "Election name must not exceed 255 characters")
    @Pattern(
            regexp = "^[A-Za-z0-9 '\\-]+$",
            message = "Election name may only contain letters, numbers, spaces, hyphens, and apostrophes")
    private String electionName;

    @NotNull
    private LocalDateTime startTime;

    @NotNull
    private LocalDateTime endTime;
}
