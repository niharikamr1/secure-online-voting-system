package com.voting.dto.response;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditLogResponse {

    private Long logId;
    private String actorType;
    private String actorId;
    private String action;
    private String ipAddress;
    private LocalDateTime createdAt;
}
