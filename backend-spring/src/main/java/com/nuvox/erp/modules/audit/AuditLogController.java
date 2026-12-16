package com.nuvox.erp.modules.audit;

import com.nuvox.erp.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/audit-logs")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
@Tag(name = "Audit Logs", description = "Immutable audit trial and system activity records")
public class AuditLogController {

    private final AuditLogService auditLogService;

    @GetMapping
    @Operation(summary = "Get recent audit logs across campus or organization")
    public ResponseEntity<ApiResponse<List<AuditLog>>> getAuditLogs(
            @RequestHeader(value = "X-Campus-Id", required = false) String campusId) {
        List<AuditLog> logs;
        if (campusId != null && !campusId.isBlank() && !campusId.equals("ALL")) {
            logs = auditLogService.getLogsByCampus(campusId);
        } else {
            logs = auditLogService.getRecentLogs();
        }
        return ResponseEntity.ok(ApiResponse.success(logs));
    }
}

