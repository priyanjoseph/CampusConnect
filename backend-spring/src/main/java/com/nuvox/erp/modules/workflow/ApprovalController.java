package com.nuvox.erp.modules.workflow;

import com.nuvox.erp.common.ApiResponse;
import com.nuvox.erp.modules.auth.CurrentUserService;
import com.nuvox.erp.modules.auth.RoleConstants;
import com.nuvox.erp.modules.users.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/core/approvals")
@RequiredArgsConstructor
public class ApprovalController {

    private final ApprovalService service;
    private final CurrentUserService currentUserService;

    @GetMapping("/pending")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'ACCOUNTANT')")
    public ResponseEntity<ApiResponse<List<ApprovalDTO.Response>>> getPending(
            @RequestHeader(value = "X-Campus-Id", required = false) String campusId
    ) {
        String role = currentUserService.getCurrentPrimaryRole();
        List<ApprovalDTO.Response> list = service.getPendingApprovals(campusId, role);
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @PostMapping("/submit")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'ACCOUNTANT')")
    public ResponseEntity<ApiResponse<ApprovalDTO.Response>> submit(
            @RequestHeader(value = "X-Campus-Id", required = false) String campusId,
            @RequestBody ApprovalDTO.CreateRequest request
    ) {
        User currentUser = currentUserService.getCurrentUser();
        ApprovalDTO.Response created = service.submitRequest(
                campusId,
                currentUser.getId(),
                currentUser.getFullName(),
                request
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Approval request submitted", created));
    }

    @PostMapping("/{id}/action")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    public ResponseEntity<ApiResponse<ApprovalDTO.Response>> executeAction(
            @PathVariable String id,
            @RequestBody ApprovalDTO.ActionRequest action
    ) {
        User currentUser = currentUserService.getCurrentUser();
        String actorRole = RoleConstants.resolvePrimaryActiveRole(currentUser);
        ApprovalDTO.Response updated = service.processAction(
                id,
                currentUser.getId(),
                currentUser.getFullName(),
                actorRole,
                action
        );
        return ResponseEntity.ok(ApiResponse.success("Action executed successfully", updated));
    }
}
