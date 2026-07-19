package com.voting.service;

import com.voting.dto.response.AuditLogResponse;
import com.voting.entity.AuditLog;
import com.voting.repository.AuditLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> getAllAuditLogs() {
        return auditLogRepository.findAll().stream()
                .sorted(Comparator.comparing(AuditLog::getCreatedAt).reversed())
                .map(al -> AuditLogResponse.builder()
                        .logId(al.getLogId())
                        .actorType(al.getActorType())
                        .actorId(al.getActorId())
                        .action(al.getAction())
                        .ipAddress(al.getIpAddress())
                        .createdAt(al.getCreatedAt())
                        .build())
                .toList();
    }
}
