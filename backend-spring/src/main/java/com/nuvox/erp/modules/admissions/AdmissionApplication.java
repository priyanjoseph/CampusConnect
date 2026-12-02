package com.nuvox.erp.modules.admissions;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "admission_applications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdmissionApplication {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "campus_id", length = 36, nullable = false)
    private String campusId;

    @Column(name = "academic_year_id", length = 36, nullable = false)
    private String academicYearId;

    @Column(name = "application_number", length = 50, unique = true, nullable = false)
    private String applicationNumber;

    @Column(name = "candidate_first_name", length = 100, nullable = false)
    private String candidateFirstName;

    @Column(name = "candidate_last_name", length = 100, nullable = false)
    private String candidateLastName;

    @Column(name = "date_of_birth", nullable = false)
    private LocalDate dateOfBirth;

    @Column(length = 20, nullable = false)
    private String gender;

    @Column(name = "target_class_id", length = 36, nullable = false)
    private String targetClassId;

    @Column(name = "parent_full_name", length = 150, nullable = false)
    private String parentFullName;

    @Column(name = "parent_email", length = 120, nullable = false)
    private String parentEmail;

    @Column(name = "parent_phone", length = 30, nullable = false)
    private String parentPhone;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String address;

    @Column(name = "previous_school", length = 150)
    private String previousSchool;

    @Column(name = "previous_grade_score", length = 50)
    private String previousGradeScore;

    @Column(length = 30, nullable = false)
    @Builder.Default
    private String status = "APPLIED"; 
    // APPLIED, UNDER_REVIEW, DOCUMENTS_VERIFIED, APPROVED, REJECTED, ENROLLED, WAITLISTED

    @Column(name = "rejection_reason", columnDefinition = "TEXT")
    private String rejectionReason;

    @Column(name = "enrolled_student_id", length = 36)
    private String enrolledStudentId;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

