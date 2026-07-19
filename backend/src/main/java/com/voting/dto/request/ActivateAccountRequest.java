package com.voting.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ActivateAccountRequest {

    @NotBlank
    private String aadhaarNumber;

    @NotBlank
    private String voterId;

    @NotBlank
    private String password;

    @NotBlank
    private String confirmPassword;
}
