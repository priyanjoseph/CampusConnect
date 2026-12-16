package com.nuvox.erp;

import com.nuvox.erp.modules.communication.CommunicationDTO;
import com.nuvox.erp.modules.communication.CommunicationService;
import com.nuvox.erp.modules.examinations.ExamSchedule;
import com.nuvox.erp.modules.examinations.ExamScheduleRepository;
import com.nuvox.erp.modules.examinations.Examination;
import com.nuvox.erp.modules.examinations.ExaminationRepository;
import com.nuvox.erp.modules.users.Role;
import com.nuvox.erp.modules.users.RoleRepository;
import com.nuvox.erp.modules.users.User;
import com.nuvox.erp.modules.users.UserRepository;
import com.nuvox.erp.modules.workflow.ApprovalDTO;
import com.nuvox.erp.modules.workflow.ApprovalService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import javax.crypto.SecretKey;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Base64;
import java.util.Date;
import java.util.Set;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@TestPropertySource(properties = {
        "jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "cors.allowed-origins=https://campusconnect-delta-tan.vercel.app"
})
class Phase2B2SecurityTest {

    private static final String TEST_SECRET_B64 = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private CommunicationService communicationService;

    @Autowired
    private ApprovalService approvalService;

    @Autowired
    private ExaminationRepository examinationRepository;

    @Autowired
    private ExamScheduleRepository examScheduleRepository;

    private SecretKey signingKey;
    private User adminUser;

    @BeforeEach
    void setUp() {
        signingKey = Keys.hmacShaKeyFor(Base64.getDecoder().decode(TEST_SECRET_B64));
        Role adminRole = roleRepository.findByName("ADMIN").orElseGet(() ->
                roleRepository.save(Role.builder()
                        .id("role-admin")
                        .name("ADMIN")
                        .displayName("Administrator")
                        .isSystem(true)
                        .permissions(Set.of())
                        .build()));

        adminUser = userRepository.findById("usr-admin").orElseGet(() ->
                userRepository.save(User.builder()
                        .id("usr-admin")
                        .organizationId("org-campusconnect-01")
                        .email("admin@campusconnect.edu")
                        .passwordHash(passwordEncoder.encode("Admin123!"))
                        .fullName("Campus Admin")
                        .defaultCampusId("camp-downtown-01")
                        .status("ACTIVE")
                        .isActive(true)
                        .mustChangePassword(false)
                        .roles(Set.of(adminRole))
                        .build()));
    }

    private String tokenForUser(String userId, String email) {
        return Jwts.builder()
                .subject(userId)
                .claim("email", email)
                .claim("jti", UUID.randomUUID().toString())
                .expiration(Date.from(Instant.now().plusSeconds(600)))
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();
    }

    @Test
    void testUnauthenticatedRequestsStillReturn401() throws Exception {
        mockMvc.perform(get("/students")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/finance/structures")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/audit-logs")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/assignments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testAuthorizedRolesCanAccessPermittedEndpoints() throws Exception {
        String superAdminToken = tokenForUser("usr-superadmin", "superadmin@campusconnect.edu");
        String adminToken = tokenForUser(adminUser.getId(), adminUser.getEmail());
        String schoolAdminToken = tokenForUser("usr-principal", "principal@campusconnect.edu");
        String teacherToken = tokenForUser("usr-teacher", "teacher@campusconnect.edu");
        String studentToken = tokenForUser("usr-student", "student@campusconnect.edu");
        String accountantToken = tokenForUser("usr-accountant", "accountant@campusconnect.edu");

        mockMvc.perform(get("/audit-logs").header("Authorization", "Bearer " + superAdminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/users").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/admissions/enquiries").header("Authorization", "Bearer " + schoolAdminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/students").header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/academics/years").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/finance/structures").header("Authorization", "Bearer " + accountantToken))
                .andExpect(status().isOk());
    }

    @Test
    void testUnauthorizedRolesReceive403() throws Exception {
        String teacherToken = tokenForUser("usr-teacher", "teacher@campusconnect.edu");
        String studentToken = tokenForUser("usr-student", "student@campusconnect.edu");
        String accountantToken = tokenForUser("usr-accountant", "accountant@campusconnect.edu");
        String schoolAdminToken = tokenForUser("usr-principal", "principal@campusconnect.edu");

        // Teacher cannot access finance, audit logs, HR payroll, or user admin
        mockMvc.perform(get("/finance/structures").header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/audit-logs").header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/users").header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/hr/staff/stf-01/payslips").header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isForbidden());

        // Student cannot create assignments, mark attendance, read admissions/finance/audit, or publish announcements
        mockMvc.perform(post("/assignments")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"sectionId\":\"sec-1\",\"subjectId\":\"sub-1\",\"title\":\"T\",\"description\":\"D\",\"dueDate\":\"2026-12-30T10:00:00\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/attendance/bulk")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"sectionId\":\"sec-1\",\"attendanceDate\":\"2026-12-16\",\"records\":[{\"studentId\":\"stu-1\",\"status\":\"PRESENT\"}]}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/admissions/enquiries").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/finance/structures").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/audit-logs").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/core/communication/announcements")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Hack\",\"content\":\"Nope\"}"))
                .andExpect(status().isForbidden());

        // Accountant cannot create assignments, manage academics, or read audit logs
        mockMvc.perform(post("/assignments")
                        .header("Authorization", "Bearer " + accountantToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"sectionId\":\"sec-1\",\"subjectId\":\"sub-1\",\"title\":\"T\",\"description\":\"D\",\"dueDate\":\"2026-12-30T10:00:00\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/academics/years")
                        .header("Authorization", "Bearer " + accountantToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"2027\",\"code\":\"AY27\",\"startDate\":\"2027-01-01\",\"endDate\":\"2027-12-31\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/audit-logs").header("Authorization", "Bearer " + accountantToken))
                .andExpect(status().isForbidden());

        // School Admin cannot read org-wide security audit logs or create campuses
        mockMvc.perform(get("/audit-logs").header("Authorization", "Bearer " + schoolAdminToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void testSpoofedXUserIdCannotChangeAuthenticatedIdentity() throws Exception {
        String teacherToken = tokenForUser("usr-teacher", "teacher@campusconnect.edu");

        // 1. Assignment creation ignores spoofed X-User-Id header
        mockMvc.perform(post("/assignments")
                        .header("Authorization", "Bearer " + teacherToken)
                        .header("X-User-Id", "usr-superadmin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sectionId": "sec-10a",
                                  "subjectId": "sub-math",
                                  "title": "Algebra Set 1",
                                  "description": "Solve problems 1-10",
                                  "dueDate": "2026-12-30T10:00:00"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.teacherUserId").value("usr-teacher"));

        // 2. Bulk attendance ignores spoofed X-User-Id header
        mockMvc.perform(post("/attendance/bulk")
                        .header("Authorization", "Bearer " + teacherToken)
                        .header("X-User-Id", "usr-principal")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sectionId": "sec-10a",
                                  "attendanceDate": "2026-12-16",
                                  "periodNumber": 1,
                                  "records": [{"studentId": "stu-001", "status": "PRESENT"}]
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data[0].recordedByUserId").value("usr-teacher"));

        // 3. Exam marks entry ignores spoofed X-User-Id header
        Examination exam = examinationRepository.save(Examination.builder()
                .id("exam-2b2-1")
                .campusId("camp-downtown-01")
                .academicYearId("ay-2026")
                .name("Unit Test")
                .code("UT2B2")
                .examType("UNIT_TEST")
                .startDate(LocalDate.of(2026, 12, 1))
                .endDate(LocalDate.of(2026, 12, 20))
                .isPublished(false)
                .build());
        ExamSchedule schedule = examScheduleRepository.save(ExamSchedule.builder()
                .id("sched-2b2-1")
                .examinationId(exam.getId())
                .classId("cls-10")
                .subjectId("sub-math")
                .examDate(LocalDate.of(2026, 12, 16))
                .startTime(LocalTime.of(9, 0))
                .endTime(LocalTime.of(11, 0))
                .maxMarks(BigDecimal.valueOf(100))
                .passMarks(BigDecimal.valueOf(40))
                .build());

        mockMvc.perform(post("/examinations/schedules/" + schedule.getId() + "/marks")
                        .header("Authorization", "Bearer " + teacherToken)
                        .header("X-User-Id", "usr-superadmin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "marks": [{"studentId": "stu-001", "marksObtained": 88.0, "isAbsent": false}]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].enteredByUserId").value("usr-teacher"));
    }

    @Test
    void testClientSuppliedUserIdAndRoleCannotImpersonateAnotherUser() throws Exception {
        String teacherToken = tokenForUser("usr-teacher", "teacher@campusconnect.edu");
        String studentToken = tokenForUser("usr-student", "student@campusconnect.edu");
        String schoolAdminToken = tokenForUser("usr-principal", "principal@campusconnect.edu");

        // Seed a private message belonging strictly to usr-teacher
        communicationService.sendMessage("camp-downtown-01", "usr-teacher", "Demo Teacher", "TEACHER",
                CommunicationDTO.MessageRequest.builder()
                        .recipientId("usr-principal")
                        .recipientName("School Principal")
                        .subject("Private Faculty Note")
                        .body("Confidential teacher message")
                        .build());

        // Student passing ?user_id=usr-teacher must NOT receive teacher's private messages
        mockMvc.perform(get("/api/v1/core/communication/messages")
                        .param("user_id", "usr-teacher")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.subject == 'Private Faculty Note')]").isEmpty());

        // Sending message derives senderId, senderName, senderRole from DB user (never usr-parent-01 / PARENT)
        mockMvc.perform(post("/api/v1/core/communication/messages")
                        .header("Authorization", "Bearer " + teacherToken)
                        .header("X-Campus-Id", "camp-downtown-01")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "recipientId": "usr-principal",
                                  "recipientName": "School Principal",
                                  "subject": "Verified Sender Check",
                                  "body": "Hello"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.senderId").value("usr-teacher"))
                .andExpect(jsonPath("$.data.senderName").value("Demo Teacher"))
                .andExpect(jsonPath("$.data.senderRole").value("TEACHER"));

        // Announcement uses authenticated user's full name instead of hardcoded "Principal Office"
        mockMvc.perform(post("/api/v1/core/communication/announcements")
                        .header("Authorization", "Bearer " + teacherToken)
                        .header("X-Campus-Id", "camp-downtown-01")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Science Fair\",\"content\":\"Tomorrow at 9 AM\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.publishedBy").value("Demo Teacher"));

        // Approval submission uses authenticated user's ID and full name (never usr-default / System User)
        mockMvc.perform(post("/api/v1/core/approvals/submit")
                        .header("Authorization", "Bearer " + teacherToken)
                        .header("X-Campus-Id", "camp-downtown-01")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"workflowType\":\"LEAVE\",\"entityId\":\"lv-1\",\"entityTitle\":\"Leave\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.applicantId").value("usr-teacher"))
                .andExpect(jsonPath("$.data.applicantName").value("Demo Teacher"));

        // Pending approvals ignores ?role=SUPER_ADMIN query parameter for non-SUPER_ADMIN
        ApprovalDTO.Response otherCampusApproval = approvalService.submitRequest(
                "camp-other-campus",
                "usr-teacher",
                "Demo Teacher",
                ApprovalDTO.CreateRequest.builder()
                        .workflowType("LEAVE")
                        .entityId("lv-other")
                        .entityTitle("Other Campus Only")
                        .build()
        );
        mockMvc.perform(get("/api/v1/core/approvals/pending")
                        .param("role", "SUPER_ADMIN")
                        .header("X-Campus-Id", "camp-downtown-01")
                        .header("Authorization", "Bearer " + schoolAdminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.id == '" + otherCampusApproval.getId() + "')]").isEmpty());
    }

    @Test
    void testStudentCannotAccessOtherStudentIdEndpointsBeforePhase2B3() throws Exception {
        String studentToken = tokenForUser("usr-student", "student@campusconnect.edu");

        mockMvc.perform(get("/students/stu-other-01").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/students/parent/usr-parent").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/attendance/students/stu-other-01/history").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/attendance/students/stu-other-01/stats").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/assignments/students/stu-other-01/submissions").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/assignments/asgn-01/submissions")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":\"stu-other-01\",\"submissionText\":\"Forged\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/examinations/students/stu-other-01/report-card").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/finance/students/stu-other-01/invoices").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/finance/students/stu-other-01/payments").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
    }
}
