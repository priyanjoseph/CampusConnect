package com.nuvox.erp.modules.admissions;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

public class AdmissionsDTO {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class EnquiryRequest {
        @NotBlank(message = "Candidate name is required")
        private String candidateName;
        @NotBlank(message = "Parent name is required")
        private String parentName;
        @NotBlank(message = "Email is required")
        @Email(message = "Valid email is required")
        private String email;
        @NotBlank(message = "Phone is required")
        private String phone;
        @NotBlank(message = "Target grade is required")
        private String gradeApplying;
        private String source;
        private String notes;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ApplicationRequest {
        @NotBlank(message = "Academic year is required")
        private String academicYearId;
        @NotBlank(message = "Target class is required")
        private String targetClassId;
        @NotBlank(message = "Candidate first name is required")
        private String candidateFirstName;
        @NotBlank(message = "Candidate last name is required")
        private String candidateLastName;
        @NotNull(message = "Date of birth is required")
        private LocalDate dateOfBirth;
        @NotBlank(message = "Gender is required")
        private String gender;
        @NotBlank(message = "Parent full name is required")
        private String parentFullName;
        @NotBlank(message = "Parent email is required")
        @Email(message = "Valid email is required")
        private String parentEmail;
        @NotBlank(message = "Parent phone is required")
        private String parentPhone;
        @NotBlank(message = "Address is required")
        private String address;
        private String previousSchool;
        private String previousGradeScore;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StatusUpdateRequest {
        @NotBlank(message = "Status is required")
        private String status; // UNDER_REVIEW, DOCUMENTS_VERIFIED, APPROVED, REJECTED, ENROLLED
        private String rejectionReason;
        private String sectionId; // needed if status == ENROLLED
        private String guardianUserId; // optional existing user ID, else matches parent
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AdmissionStatsResponse {
        private long totalEnquiries;
        private long totalApplied;
        private long underReview;
        private long approved;
        private long enrolled;
        private long rejected;
    }
}

