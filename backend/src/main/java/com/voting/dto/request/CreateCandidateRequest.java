package com.voting.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateCandidateRequest {

    @NotBlank
    @Size(max = 255, message = "Candidate name must not exceed 255 characters")
    @Pattern(
            regexp = "^[A-Za-z '\\-]+$",
            message = "Candidate name may only contain letters, spaces, hyphens, and apostrophes")
    private String candidateName;

    @NotBlank
    @Size(max = 255, message = "Party name must not exceed 255 characters")
    @Pattern(
            regexp = "^[A-Za-z '\\-]+$",
            message = "Party name may only contain letters, spaces, hyphens, and apostrophes")
    private String partyName;

    @NotNull
    private Long constituencyId;

    @NotNull
    private Long electionId;
}
