package com.nuvox.erp.modules.audit;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public List<AuditLog> getRecentLogs() {
        return auditLogRepository.findTop50ByOrderByTimestampDesc();
    }

    public List<AuditLog> getLogsByCampus(String campusId) {
        return auditLogRepository.findByCampusIdOrderByTimestampDesc(campusId);
    }

    public void logAction(String userId, String campusId, String action, String entityName, String entityId, String ipAddress, String details) {
        LocalDateTime now = LocalDateTime.now();
        AuditLog log = AuditLog.builder()
                .userId(userId)
                .campusId(campusId)
                .action(action)
                .entityName(entityName)
                .entityType(entityName)
                .entityId(entityId)
                .ipAddress(ipAddress)
                .details(details)
                .timestamp(now)
                .createdAt(now)
                .build();
        auditLogRepository.save(log);
    }
}

