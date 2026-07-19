package com.voting.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateConstituencyRequest {

    @NotBlank
    @Size(max = 255, message = "Constituency name must not exceed 255 characters")
    @Pattern(
            regexp = "^[A-Za-z '\\-]+$",
            message = "Constituency name may only contain letters, spaces, hyphens, and apostrophes")
    private String constituencyName;

    @NotBlank
    @Size(max = 100, message = "State must not exceed 100 characters")
    private String state;
}
