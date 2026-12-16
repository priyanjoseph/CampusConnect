package com.nuvox.erp;

import com.nuvox.erp.modules.academics.ClassSection;
import com.nuvox.erp.modules.academics.SchoolClass;
import com.nuvox.erp.modules.academics.SchoolClassRepository;
import com.nuvox.erp.modules.assignments.Assignment;
import com.nuvox.erp.modules.assignments.AssignmentRepository;
import com.nuvox.erp.modules.assignments.AssignmentSubmission;
import com.nuvox.erp.modules.assignments.AssignmentSubmissionRepository;
import com.nuvox.erp.modules.attendance.StudentAttendance;
import com.nuvox.erp.modules.attendance.StudentAttendanceRepository;
import com.nuvox.erp.modules.examinations.ExamMark;
import com.nuvox.erp.modules.examinations.ExamMarkRepository;
import com.nuvox.erp.modules.examinations.ExamSchedule;
import com.nuvox.erp.modules.examinations.ExamScheduleRepository;
import com.nuvox.erp.modules.examinations.Examination;
import com.nuvox.erp.modules.examinations.ExaminationRepository;
import com.nuvox.erp.modules.finance.Invoice;
import com.nuvox.erp.modules.finance.InvoiceRepository;
import com.nuvox.erp.modules.finance.Payment;
import com.nuvox.erp.modules.finance.PaymentRepository;
import com.nuvox.erp.modules.students.Student;
import com.nuvox.erp.modules.students.StudentRepository;
import com.nuvox.erp.modules.users.Role;
import com.nuvox.erp.modules.users.RoleRepository;
import com.nuvox.erp.modules.users.User;
import com.nuvox.erp.modules.users.UserRepository;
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
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Base64;
import java.util.Date;
import java.util.Set;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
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
class Phase2B3StudentOwnershipTest {

    private static final String TEST_SECRET_B64 = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private SchoolClassRepository classRepository;

    @Autowired
    private AssignmentRepository assignmentRepository;

    @Autowired
    private AssignmentSubmissionRepository submissionRepository;

    @Autowired
    private StudentAttendanceRepository attendanceRepository;

    @Autowired
    private ExaminationRepository examinationRepository;

    @Autowired
    private ExamScheduleRepository examScheduleRepository;

    @Autowired
    private ExamMarkRepository examMarkRepository;

    @Autowired
    private InvoiceRepository invoiceRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private SecretKey signingKey;
    private Role studentRole;

    @BeforeEach
    void setUp() {
        signingKey = Keys.hmacShaKeyFor(Base64.getDecoder().decode(TEST_SECRET_B64));
        studentRole = roleRepository.findByName("STUDENT").orElseThrow();

        if (!classRepository.existsById("cls-2b3")) {
            SchoolClass cls = SchoolClass.builder()
                    .id("cls-2b3")
                    .campusId("camp-downtown-01")
                    .name("Grade 10")
                    .code("G10")
                    .displayOrder(10)
                    .build();
            ClassSection sec = ClassSection.builder()
                    .id("sec-2b3")
                    .schoolClass(cls)
                    .name("Section A")
                    .code("A")
                    .build();
            cls.getSections().add(sec);
            classRepository.save(cls);
        }

        // Student A: Exact ID ownership (User.id == Student.id)
        saveStudentUser("stu-2b3-exact", "exact.student@campusconnect.edu");
        saveStudent("stu-2b3-exact", "ADM-2B3-01", "exact.student@campusconnect.edu");

        // Student B: Unique case-insensitive email ownership (User.id != Student.id)
        saveStudentUser("usr-2b3-email", "Unique.Student@CampusConnect.EDU");
        saveStudent("stu-2b3-email-rec", "ADM-2B3-02", "unique.student@campusconnect.edu");

        // Student C: Duplicate student emails (must always get 403)
        saveStudentUser("usr-2b3-dup", "duplicate.student@campusconnect.edu");
        saveStudent("stu-2b3-dup-1", "ADM-2B3-03", "duplicate.student@campusconnect.edu");
        saveStudent("stu-2b3-dup-2", "ADM-2B3-04", "DUPLICATE.STUDENT@campusconnect.edu");

        // Seed academic, attendance, exam, and finance records for Student A and Student B
        seedStudentRecords("stu-2b3-exact");
        seedStudentRecords("stu-2b3-email-rec");
    }

    private void saveStudentUser(String id, String email) {
        if (userRepository.existsById(id)) {
            return;
        }
        userRepository.save(User.builder()
                .id(id)
                .organizationId("org-campusconnect-01")
                .email(email)
                .passwordHash(passwordEncoder.encode("TestPass123!"))
                .fullName("User " + id)
                .defaultCampusId("camp-downtown-01")
                .status("ACTIVE")
                .isActive(true)
                .mustChangePassword(false)
                .roles(Set.of(studentRole))
                .build());
    }

    private void saveStudent(String id, String admNum, String email) {
        if (studentRepository.existsById(id)) {
            return;
        }
        studentRepository.save(Student.builder()
                .id(id)
                .campusId("camp-downtown-01")
                .admissionNumber(admNum)
                .rollNumber("1")
                .firstName("Student")
                .lastName(id)
                .dateOfBirth(LocalDate.of(2012, 1, 15))
                .gender("FEMALE")
                .email(email)
                .classId("cls-2b3")
                .sectionId("sec-2b3")
                .admissionDate(LocalDate.of(2025, 4, 1))
                .status("ACTIVE")
                .build());
    }

    private void seedStudentRecords(String studentId) {
        String asgnId = "asgn-2b3-shared";
        if (!assignmentRepository.existsById(asgnId)) {
            assignmentRepository.save(Assignment.builder()
                    .id(asgnId)
                    .sectionId("sec-2b3")
                    .subjectId("sub-math")
                    .teacherUserId("usr-teacher")
                    .title("Phase 2B3 Homework")
                    .description("Complete exercises")
                    .dueDate(LocalDateTime.now().plusDays(3))
                    .build());
        }

        String subId = "subm-" + studentId;
        if (!submissionRepository.existsById(subId)) {
            submissionRepository.save(AssignmentSubmission.builder()
                    .id(subId)
                    .assignmentId(asgnId)
                    .studentId(studentId)
                    .submissionText("Submission by " + studentId)
                    .status("SUBMITTED")
                    .build());
        }

        String attId = "att-" + studentId;
        if (!attendanceRepository.existsById(attId)) {
            attendanceRepository.save(StudentAttendance.builder()
                    .id(attId)
                    .studentId(studentId)
                    .sectionId("sec-2b3")
                    .attendanceDate(LocalDate.of(2026, 12, 15))
                    .status("PRESENT")
                    .recordedByUserId("usr-teacher")
                    .build());
        }

        String examId = "exam-2b3-shared";
        if (!examinationRepository.existsById(examId)) {
            examinationRepository.save(Examination.builder()
                    .id(examId)
                    .campusId("camp-downtown-01")
                    .academicYearId("ay-2026")
                    .name("Term Exam 2B3")
                    .code("TE2B3")
                    .examType("TERM_END")
                    .startDate(LocalDate.of(2026, 12, 1))
                    .endDate(LocalDate.of(2026, 12, 10))
                    .isPublished(true)
                    .build());
        }
        String schedId = "sched-2b3-shared";
        if (!examScheduleRepository.existsById(schedId)) {
            examScheduleRepository.save(ExamSchedule.builder()
                    .id(schedId)
                    .examinationId(examId)
                    .classId("cls-2b3")
                    .subjectId("sub-math")
                    .examDate(LocalDate.of(2026, 12, 5))
                    .startTime(LocalTime.of(9, 0))
                    .endTime(LocalTime.of(11, 0))
                    .maxMarks(BigDecimal.valueOf(100))
                    .passMarks(BigDecimal.valueOf(40))
                    .build());
        }
        String markId = "mark-" + studentId;
        if (!examMarkRepository.existsById(markId)) {
            examMarkRepository.save(ExamMark.builder()
                    .id(markId)
                    .examScheduleId(schedId)
                    .studentId(studentId)
                    .marksObtained(BigDecimal.valueOf(92))
                    .grade("A+")
                    .isAbsent(false)
                    .enteredByUserId("usr-teacher")
                    .build());
        }

        String invId = "inv-" + studentId;
        if (!invoiceRepository.existsById(invId)) {
            invoiceRepository.save(Invoice.builder()
                    .id(invId)
                    .invoiceNumber("INV-2B3-" + studentId)
                    .studentId(studentId)
                    .feeStructureId("fs-2b3")
                    .subtotal(BigDecimal.valueOf(1000))
                    .totalAmount(BigDecimal.valueOf(1000))
                    .paidAmount(BigDecimal.valueOf(500))
                    .balanceAmount(BigDecimal.valueOf(500))
                    .dueDate(LocalDate.of(2026, 12, 31))
                    .status("PARTIALLY_PAID")
                    .build());
        }

        String payId = "pay-" + studentId;
        if (!paymentRepository.existsById(payId)) {
            paymentRepository.save(Payment.builder()
                    .id(payId)
                    .receiptNumber("RCP-2B3-" + studentId)
                    .invoiceId(invId)
                    .studentId(studentId)
                    .payerUserId(studentId)
                    .amount(BigDecimal.valueOf(500))
                    .paymentMethod("UPI")
                    .transactionReference("TXN-" + studentId)
                    .build());
        }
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
    void testExactIdOwnedStudentCanAccessOwnRecordsAndSubmitOwnHomework() throws Exception {
        String token = tokenForUser("stu-2b3-exact", "exact.student@campusconnect.edu");

        mockMvc.perform(get("/students/stu-2b3-exact").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value("stu-2b3-exact"));

        mockMvc.perform(get("/attendance/students/stu-2b3-exact/history").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].studentId").value("stu-2b3-exact"));

        mockMvc.perform(get("/attendance/students/stu-2b3-exact/stats").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.studentId").value("stu-2b3-exact"));

        mockMvc.perform(get("/assignments/students/stu-2b3-exact/submissions").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].studentId").value("stu-2b3-exact"));

        mockMvc.perform(get("/examinations/students/stu-2b3-exact/report-card").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)));

        mockMvc.perform(get("/finance/students/stu-2b3-exact/invoices").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].studentId").value("stu-2b3-exact"));

        mockMvc.perform(get("/finance/students/stu-2b3-exact/payments").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].studentId").value("stu-2b3-exact"));

        // Student submits homework without passing studentId: server derives stu-2b3-exact
        mockMvc.perform(post("/assignments/asgn-2b3-shared/submissions")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"submissionText\":\"Updated self submission\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.studentId").value("stu-2b3-exact"));
    }

    @Test
    void testUniqueEmailOwnedStudentCanAccessOwnRecords() throws Exception {
        String token = tokenForUser("usr-2b3-email", "Unique.Student@CampusConnect.EDU");

        mockMvc.perform(get("/students/stu-2b3-email-rec").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value("stu-2b3-email-rec"));

        mockMvc.perform(get("/finance/students/stu-2b3-email-rec/invoices").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].studentId").value("stu-2b3-email-rec"));
    }

    @Test
    void testStudentCannotAccessOtherStudentOrCreateFinanceRecords() throws Exception {
        String studentAToken = tokenForUser("stu-2b3-exact", "exact.student@campusconnect.edu");

        // Student A tries to access Student B's ID across every student-scoped endpoint
        mockMvc.perform(get("/students/stu-2b3-email-rec").header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/attendance/students/stu-2b3-email-rec/history").header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/attendance/students/stu-2b3-email-rec/stats").header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/assignments/students/stu-2b3-email-rec/submissions").header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/examinations/students/stu-2b3-email-rec/report-card").header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/finance/students/stu-2b3-email-rec/invoices").header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/finance/students/stu-2b3-email-rec/payments").header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isForbidden());

        // Conflicting studentId in assignment submission body returns 403
        mockMvc.perform(post("/assignments/asgn-2b3-shared/submissions")
                        .header("Authorization", "Bearer " + studentAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":\"stu-2b3-email-rec\",\"submissionText\":\"Impersonated\"}"))
                .andExpect(status().isForbidden());

        // Student cannot tag another studentId on direct messages
        mockMvc.perform(post("/api/v1/core/communication/messages")
                        .header("Authorization", "Bearer " + studentAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"recipientId\":\"usr-teacher\",\"subject\":\"Hi\",\"body\":\"Test\",\"studentId\":\"stu-2b3-email-rec\"}"))
                .andExpect(status().isForbidden());

        // Student cannot create/modify finance payments or invoices
        mockMvc.perform(post("/finance/payments")
                        .header("Authorization", "Bearer " + studentAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"invoiceId\":\"inv-stu-2b3-exact\",\"amount\":500.0,\"paymentMethod\":\"UPI\",\"transactionReference\":\"TXN-HACK\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/finance/invoices")
                        .header("Authorization", "Bearer " + studentAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":\"stu-2b3-exact\",\"feeStructureId\":\"fs-2b3\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void testUnlinkedDemoStudentAndDuplicateEmailsReturn403() throws Exception {
        String demoStudentToken = tokenForUser("usr-student", "student@campusconnect.edu");
        String dupStudentToken = tokenForUser("usr-2b3-dup", "duplicate.student@campusconnect.edu");

        // Unlinked demo account cannot access even if guessing a valid student ID
        mockMvc.perform(get("/students/stu-2b3-exact").header("Authorization", "Bearer " + demoStudentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/assignments/asgn-2b3-shared/submissions")
                        .header("Authorization", "Bearer " + demoStudentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"submissionText\":\"Unlinked\"}"))
                .andExpect(status().isForbidden());

        // Duplicate student emails cannot establish ownership even for one of the matching IDs
        mockMvc.perform(get("/students/stu-2b3-dup-1").header("Authorization", "Bearer " + dupStudentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/finance/students/stu-2b3-dup-1/invoices").header("Authorization", "Bearer " + dupStudentToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void testStaffRoleAccessRemainsIntact() throws Exception {
        String teacherToken = tokenForUser("usr-teacher", "teacher@campusconnect.edu");
        String accountantToken = tokenForUser("usr-accountant", "accountant@campusconnect.edu");

        // Teacher retains academic/student access (but still blocked from finance)
        mockMvc.perform(get("/students/stu-2b3-exact").header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value("stu-2b3-exact"));
        mockMvc.perform(get("/attendance/students/stu-2b3-email-rec/history").header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/examinations/students/stu-2b3-exact/report-card").header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/finance/students/stu-2b3-exact/invoices").header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isForbidden());

        // Accountant retains finance access (but remains blocked from academic student profile)
        mockMvc.perform(get("/finance/students/stu-2b3-exact/invoices").header("Authorization", "Bearer " + accountantToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/finance/students/stu-2b3-exact/payments").header("Authorization", "Bearer " + accountantToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/students/stu-2b3-exact").header("Authorization", "Bearer " + accountantToken))
                .andExpect(status().isForbidden());
    }
}
