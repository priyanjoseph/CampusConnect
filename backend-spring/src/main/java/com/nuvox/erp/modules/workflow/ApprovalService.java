package com.nuvox.erp.modules.workflow;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ApprovalService {

    private final ApprovalRequestRepository repository;

    @Transactional(readOnly = true)
    public List<ApprovalDTO.Response> getPendingApprovals(String campusId, String role) {
        List<ApprovalRequest> requests;
        if ("SUPER_ADMIN".equalsIgnoreCase(role)) {
            requests = repository.findAll().stream()
                    .filter(r -> "PENDING".equalsIgnoreCase(r.getStatus()))
                    .collect(Collectors.toList());
        } else if (campusId != null) {
            requests = repository.findByCampusIdAndStatus(campusId, "PENDING");
        } else {
            requests = repository.findAll().stream()
                    .filter(r -> "PENDING".equalsIgnoreCase(r.getStatus()))
                    .collect(Collectors.toList());
        }
        return requests.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional
    public ApprovalDTO.Response submitRequest(String campusId, String applicantId, String applicantName, ApprovalDTO.CreateRequest request) {
        int totalStages = ("EXPENSE".equalsIgnoreCase(request.getWorkflowType()) || "CONCESSION".equalsIgnoreCase(request.getWorkflowType())) ? 2 : 1;
        
        ApprovalRequest entity = ApprovalRequest.builder()
                .campusId(campusId != null ? campusId : "c-downtown-01")
                .workflowType(request.getWorkflowType())
                .entityId(request.getEntityId())
                .entityTitle(request.getEntityTitle())
                .applicantId(applicantId)
                .applicantName(applicantName)
                .currentStage(1)
                .totalStages(totalStages)
                .status("PENDING")
                .approverRole(request.getApproverRole() != null ? request.getApproverRole() : "SCHOOL_ADMIN")
                .comments(request.getComments())
                .build();

        return mapToResponse(repository.save(entity));
    }

    @Transactional
    public ApprovalDTO.Response processAction(String id, String actorId, String actorName, String actorRole, ApprovalDTO.ActionRequest action) {
        ApprovalRequest req = repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Approval request not found: " + id));

        // Separation of duties rule: applicant cannot approve their own request unless SUPER_ADMIN
        if (req.getApplicantId().equals(actorId) && !"SUPER_ADMIN".equalsIgnoreCase(actorRole)) {
            throw new IllegalStateException("Separation of duties violation: Applicant cannot approve their own request.");
        }

        if ("APPROVE".equalsIgnoreCase(action.getAction())) {
            if (req.getCurrentStage() < req.getTotalStages()) {
                req.setCurrentStage(req.getCurrentStage() + 1);
                req.setComments("Stage 1 approved by " + actorName + ". Forwarded for final sign-off.");
            } else {
                req.setStatus("APPROVED");
                req.setComments(action.getComments() != null ? action.getComments() : "Approved by " + actorName);
            }
        } else if ("REJECT".equalsIgnoreCase(action.getAction())) {
            if (action.getRejectionReason() == null || action.getRejectionReason().isBlank()) {
                throw new IllegalArgumentException("Rejection reason is mandatory when declining an approval request.");
            }
            req.setStatus("REJECTED");
            req.setRejectionReason(action.getRejectionReason());
            req.setComments(action.getComments());
        } else if ("ESCALATE".equalsIgnoreCase(action.getAction())) {
            req.setStatus("ESCALATED");
            req.setApproverRole("SUPER_ADMIN");
            req.setComments("Escalated to Executive Board by " + actorName);
        } else {
            throw new IllegalArgumentException("Invalid action: " + action.getAction());
        }

        return mapToResponse(repository.save(req));
    }

    private ApprovalDTO.Response mapToResponse(ApprovalRequest req) {
        return ApprovalDTO.Response.builder()
                .id(req.getId())
                .campusId(req.getCampusId())
                .workflowType(req.getWorkflowType())
                .entityId(req.getEntityId())
                .entityTitle(req.getEntityTitle())
                .applicantId(req.getApplicantId())
                .applicantName(req.getApplicantName())
                .currentStage(req.getCurrentStage())
                .totalStages(req.getTotalStages())
                .status(req.getStatus())
                .approverRole(req.getApproverRole())
                .comments(req.getComments())
                .rejectionReason(req.getRejectionReason())
                .createdAt(req.getCreatedAt())
                .build();
    }
}

