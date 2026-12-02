package com.nuvox.erp.modules.workflow;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class ApprovalDTO {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateRequest {
        private String workflowType;
        private String entityId;
        private String entityTitle;
        private String approverRole;
        private String comments;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ActionRequest {
        private String action; // APPROVE, REJECT, ESCALATE
        private String comments;
        private String rejectionReason;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private String id;
        private String campusId;
        private String workflowType;
        private String entityId;
        private String entityTitle;
        private String applicantId;
        private String applicantName;
        private Integer currentStage;
        private Integer totalStages;
        private String status;
        private String approverRole;
        private String comments;
        private String rejectionReason;
        private LocalDateTime createdAt;
    }
}

