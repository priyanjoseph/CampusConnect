package com.nuvox.erp.modules.workflow;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ApprovalRequestRepository extends JpaRepository<ApprovalRequest, String> {
    List<ApprovalRequest> findByCampusIdAndStatus(String campusId, String status);
    List<ApprovalRequest> findByCampusIdAndApproverRoleAndStatus(String campusId, String approverRole, String status);
    List<ApprovalRequest> findByWorkflowTypeAndStatus(String workflowType, String status);
}

