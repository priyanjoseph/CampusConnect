package com.nuvox.erp.modules.workflow;

import com.nuvox.erp.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/core/approvals")
@RequiredArgsConstructor
public class ApprovalController {

    private final ApprovalService service;

    @GetMapping("/pending")
    public ResponseEntity<ApiResponse<List<ApprovalDTO.Response>>> getPending(
            @RequestHeader(value = "X-Campus-Id", required = false) String campusId,
            @RequestParam(value = "role", defaultValue = "SCHOOL_ADMIN") String role
    ) {
        List<ApprovalDTO.Response> list = service.getPendingApprovals(campusId, role);
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @PostMapping("/submit")
    public ResponseEntity<ApiResponse<ApprovalDTO.Response>> submit(
            @RequestHeader(value = "X-Campus-Id", required = false) String campusId,
            @RequestBody ApprovalDTO.CreateRequest request
    ) {
        ApprovalDTO.Response created = service.submitRequest(campusId, "usr-default", "System User", request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Approval request submitted", created));
    }

    @PostMapping("/{id}/action")
    public ResponseEntity<ApiResponse<ApprovalDTO.Response>> executeAction(
            @PathVariable String id,
            @RequestBody ApprovalDTO.ActionRequest action
    ) {
        ApprovalDTO.Response updated = service.processAction(id, "usr-admin-01", "Administrator", "SCHOOL_ADMIN", action);
        return ResponseEntity.ok(ApiResponse.success("Action executed successfully", updated));
    }
}
