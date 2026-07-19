package com.voting.dto.response;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ErrorResponse {

    private boolean success;
    private String message;
    private String errorCode;
    private String timestamp;
}
