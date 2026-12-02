package com.nuvox.erp;

import com.nuvox.erp.modules.workflow.*;
import com.nuvox.erp.modules.communication.*;
import com.nuvox.erp.modules.reports.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class Phase3EnterpriseIntegrationTest {

    // 1. Workflow & Approvals Mocks
    @Mock
    private ApprovalRequestRepository approvalRequestRepository;
    @InjectMocks
    private ApprovalService approvalService;

    // 2. Communication Mocks
    @Mock
    private SchoolAnnouncementRepository announcementRepository;
    @Mock
    private DirectMessageRepository messageRepository;
    @InjectMocks
    private CommunicationService communicationService;

    // 3. Reports Service
    private ReportsService reportsService = new ReportsService();

    @Test
    void testWorkflow_SubmitAndApproveWithSeparationOfDuties() {
        // 1. Submit approval request
        ApprovalDTO.CreateRequest req = ApprovalDTO.CreateRequest.builder()
                .workflowType("LEAVE")
                .entityId("lv-teacher-01")
                .entityTitle("Medical Leave Application")
                .approverRole("SCHOOL_ADMIN")
                .comments("Absence due to scheduled medical procedure")
                .build();

        when(approvalRequestRepository.save(any(ApprovalRequest.class))).thenAnswer(i -> {
            ApprovalRequest ar = i.getArgument(0);
            ar.setId("appr-101");
            return ar;
        });

        ApprovalDTO.Response created = approvalService.submitRequest("campus-main", "usr-sarah", "Sarah Jenkins", req);
        assertNotNull(created.getId());
        assertEquals("PENDING", created.getStatus());
        assertEquals(1, created.getCurrentStage());

        // 2. Test Separation of Duties: Applicant cannot approve their own request
        ApprovalRequest entity = ApprovalRequest.builder()
                .id("appr-101")
                .campusId("campus-main")
                .workflowType("LEAVE")
                .applicantId("usr-sarah")
                .applicantName("Sarah Jenkins")
                .currentStage(1)
                .totalStages(1)
                .status("PENDING")
                .build();
        when(approvalRequestRepository.findById("appr-101")).thenReturn(Optional.of(entity));

        ApprovalDTO.ActionRequest actionReq = ApprovalDTO.ActionRequest.builder()
                .action("APPROVE")
                .comments("Self approval attempt")
                .build();

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            approvalService.processAction("appr-101", "usr-sarah", "Sarah Jenkins", "TEACHER", actionReq);
        });
        assertTrue(ex.getMessage().contains("Separation of duties"));

        // 3. School Admin successfully approves
        ApprovalDTO.Response approved = approvalService.processAction("appr-101", "usr-principal", "Dr. Eleanor Vance", "SCHOOL_ADMIN", actionReq);
        assertEquals("APPROVED", approved.getStatus());
    }

    @Test
    void testCommunication_AnnouncementsAndDirectMessaging() {
        // 1. Publish announcement
        CommunicationDTO.AnnouncementRequest annReq = CommunicationDTO.AnnouncementRequest.builder()
                .title("Term 2 Sports Gala")
                .content("Inter-house athletic competitions start next Monday.")
                .targetRole("ALL")
                .priority("NORMAL")
                .build();

        when(announcementRepository.save(any(SchoolAnnouncement.class))).thenAnswer(i -> {
            SchoolAnnouncement sa = i.getArgument(0);
            sa.setId("ann-201");
            return sa;
        });

        CommunicationDTO.AnnouncementResponse ann = communicationService.createAnnouncement("campus-main", "Principal Vance", annReq);
        assertNotNull(ann.getId());
        assertEquals("Term 2 Sports Gala", ann.getTitle());
        assertEquals("Principal Vance", ann.getPublishedBy());

        // 2. Send direct message between parent and teacher
        CommunicationDTO.MessageRequest msgReq = CommunicationDTO.MessageRequest.builder()
                .recipientId("teacher-01")
                .recipientName("Sarah Jenkins")
                .subject("Science Fair Project Approval")
                .body("Can Aryan build a solar oven for the science fair?")
                .studentId("stu-aryan")
                .build();

        when(messageRepository.save(any(DirectMessage.class))).thenAnswer(i -> {
            DirectMessage dm = i.getArgument(0);
            dm.setId("msg-301");
            return dm;
        });

        CommunicationDTO.MessageResponse msg = communicationService.sendMessage("campus-main", "parent-raj", "Rajesh Sharma", "PARENT", msgReq);
        assertNotNull(msg.getId());
        assertEquals("PARENT", msg.getSenderRole());
        assertFalse(msg.getIsRead());
    }

    @Test
    void testReports_AcademicFinancialAndAdmissionsIntelligence() {
        // 1. Academic Performance BI Report
        ReportsDTO.AcademicReport acad = reportsService.getAcademicReport("campus-main");
        assertNotNull(acad);
        assertEquals("2026-2027", acad.getAcademicYear());
        assertTrue(acad.getGradeDistribution().size() >= 4);

        // 2. Financial Collections BI Report
        ReportsDTO.FinancialReport fin = reportsService.getFinancialReport("campus-main");
        assertNotNull(fin);
        assertTrue((Double) fin.getTotals().get("gross_billed_fees") > 0);
        assertEquals(2, fin.getFeeHeadBreakdown().size());

        // 3. Admissions Funnel Report
        ReportsDTO.AdmissionsReport adm = reportsService.getAdmissionsReport("campus-main");
        assertNotNull(adm);
        assertTrue((Integer) adm.getFunnel().get("enquiries_logged") > 0);
    }
}
