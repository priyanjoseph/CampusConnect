package com.nuvox.erp.modules.workflow;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "approval_requests")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApprovalRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "campus_id", length = 36, nullable = false)
    private String campusId;

    @Column(name = "workflow_type", nullable = false)
    private String workflowType; // ADMISSION, LEAVE, CONCESSION, REFUND, EXPENSE, PAYROLL, RESULT

    @Column(name = "entity_id", nullable = false)
    private String entityId;

    @Column(name = "entity_title", nullable = false)
    private String entityTitle;

    @Column(name = "applicant_id", nullable = false)
    private String applicantId;

    @Column(name = "applicant_name", nullable = false)
    private String applicantName;

    @Builder.Default
    @Column(name = "current_stage", nullable = false)
    private Integer currentStage = 1;

    @Builder.Default
    @Column(name = "total_stages", nullable = false)
    private Integer totalStages = 1;

    @Builder.Default
    @Column(name = "status", nullable = false)
    private String status = "PENDING"; // PENDING, APPROVED, REJECTED, ESCALATED

    @Column(name = "approver_role", nullable = false)
    private String approverRole;

    @Column(name = "assigned_approver_id")
    private String assignedApproverId;

    @Column(name = "rejection_reason")
    private String rejectionReason;

    @Column(name = "comments")
    private String comments;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}

