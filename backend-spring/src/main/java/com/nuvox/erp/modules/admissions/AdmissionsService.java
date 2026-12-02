package com.nuvox.erp.modules.admissions;

import com.nuvox.erp.modules.students.Student;
import com.nuvox.erp.modules.students.StudentGuardian;
import com.nuvox.erp.modules.students.StudentGuardianRepository;
import com.nuvox.erp.modules.students.StudentRepository;
import com.nuvox.erp.modules.users.User;
import com.nuvox.erp.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AdmissionsService {

    private final AdmissionEnquiryRepository enquiryRepository;
    private final AdmissionApplicationRepository applicationRepository;
    private final StudentRepository studentRepository;
    private final StudentGuardianRepository guardianRepository;
    private final UserRepository userRepository;

    @Transactional
    public AdmissionEnquiry createEnquiry(String campusId, AdmissionsDTO.EnquiryRequest req) {
        AdmissionEnquiry enq = AdmissionEnquiry.builder()
                .id(UUID.randomUUID().toString())
                .campusId(campusId)
                .candidateName(req.getCandidateName())
                .parentName(req.getParentName())
                .email(req.getEmail())
                .phone(req.getPhone())
                .gradeApplying(req.getGradeApplying())
                .source(req.getSource() != null ? req.getSource() : "WEBSITE")
                .notes(req.getNotes())
                .status("NEW")
                .build();
        return enquiryRepository.save(enq);
    }

    public List<AdmissionEnquiry> getEnquiries(String campusId) {
        return enquiryRepository.findByCampusIdOrderByCreatedAtDesc(campusId);
    }

    @Transactional
    public AdmissionApplication submitApplication(String campusId, AdmissionsDTO.ApplicationRequest req) {
        long count = applicationRepository.count();
        String appNum = String.format("APP-2026-%04d", count + 1);

        AdmissionApplication app = AdmissionApplication.builder()
                .id(UUID.randomUUID().toString())
                .campusId(campusId)
                .academicYearId(req.getAcademicYearId())
                .applicationNumber(appNum)
                .candidateFirstName(req.getCandidateFirstName())
                .candidateLastName(req.getCandidateLastName())
                .dateOfBirth(req.getDateOfBirth())
                .gender(req.getGender())
                .targetClassId(req.getTargetClassId())
                .parentFullName(req.getParentFullName())
                .parentEmail(req.getParentEmail())
                .parentPhone(req.getParentPhone())
                .address(req.getAddress())
                .previousSchool(req.getPreviousSchool())
                .previousGradeScore(req.getPreviousGradeScore())
                .status("APPLIED")
                .build();
        return applicationRepository.save(app);
    }

    public List<AdmissionApplication> getApplications(String campusId) {
        return applicationRepository.findByCampusIdOrderByCreatedAtDesc(campusId);
    }

    @Transactional
    public AdmissionApplication updateStatus(String applicationId, AdmissionsDTO.StatusUpdateRequest req) {
        AdmissionApplication app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new IllegalArgumentException("Application not found with id: " + applicationId));

        app.setStatus(req.getStatus());
        if ("REJECTED".equalsIgnoreCase(req.getStatus())) {
            app.setRejectionReason(req.getRejectionReason());
        }

        // If enrolled, trigger student record creation (Workflow #2)
        if ("ENROLLED".equalsIgnoreCase(req.getStatus())) {
            if (app.getEnrolledStudentId() == null) {
                Student student = enrollStudentFromApplication(app, req.getSectionId(), req.getGuardianUserId());
                app.setEnrolledStudentId(student.getId());
            }
        }

        return applicationRepository.save(app);
    }

    @Transactional
    public Student enrollStudentFromApplication(AdmissionApplication app, String sectionId, String guardianUserId) {
        long studentCount = studentRepository.count();
        String admNumber = String.format("ADM-2026-%04d", studentCount + 1);

        Student student = Student.builder()
                .id(UUID.randomUUID().toString())
                .campusId(app.getCampusId())
                .admissionNumber(admNumber)
                .rollNumber(String.valueOf(studentCount + 1))
                .firstName(app.getCandidateFirstName())
                .lastName(app.getCandidateLastName())
                .dateOfBirth(app.getDateOfBirth())
                .gender(app.getGender())
                .address(app.getAddress())
                .classId(app.getTargetClassId())
                .sectionId(sectionId != null ? sectionId : "sec-10a-default")
                .admissionDate(LocalDate.now())
                .emergencyContactName(app.getParentFullName())
                .emergencyContactPhone(app.getParentPhone())
                .status("ACTIVE")
                .build();

        student = studentRepository.save(student);

        // Find or link parent guardian user account
        String parentUserId = guardianUserId;
        if (parentUserId == null) {
            parentUserId = userRepository.findByEmail(app.getParentEmail())
                    .map(User::getId)
                    .orElse(null);
        }

        if (parentUserId != null) {
            StudentGuardian sg = StudentGuardian.builder()
                    .studentId(student.getId())
                    .guardianUserId(parentUserId)
                    .relationship("PARENT")
                    .isPrimaryContact(true)
                    .build();
            guardianRepository.save(sg);
        }

        return student;
    }

    public AdmissionsDTO.AdmissionStatsResponse getStats(String campusId) {
        return AdmissionsDTO.AdmissionStatsResponse.builder()
                .totalEnquiries(enquiryRepository.count())
                .totalApplied(applicationRepository.count())
                .underReview(applicationRepository.countByCampusIdAndStatus(campusId, "UNDER_REVIEW"))
                .approved(applicationRepository.countByCampusIdAndStatus(campusId, "APPROVED"))
                .enrolled(applicationRepository.countByCampusIdAndStatus(campusId, "ENROLLED"))
                .rejected(applicationRepository.countByCampusIdAndStatus(campusId, "REJECTED"))
                .build();
    }
}
