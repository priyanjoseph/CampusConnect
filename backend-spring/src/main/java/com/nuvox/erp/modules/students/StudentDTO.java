package com.nuvox.erp.modules.students;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

public class StudentDTO {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateRequest {
        @NotBlank(message = "First name is required")
        private String firstName;
        @NotBlank(message = "Last name is required")
        private String lastName;
        @NotNull(message = "Date of birth is required")
        private LocalDate dateOfBirth;
        @NotBlank(message = "Gender is required")
        private String gender;
        private String bloodGroup;
        private String email;
        private String phone;
        private String address;
        @NotBlank(message = "Class ID is required")
        private String classId;
        @NotBlank(message = "Section ID is required")
        private String sectionId;
        private String guardianUserId; // parent to link
        private String relationship;
        private String emergencyContactName;
        private String emergencyContactPhone;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Student360Response {
        private String id;
        private String campusId;
        private String admissionNumber;
        private String rollNumber;
        private String fullName;
        private String firstName;
        private String lastName;
        private LocalDate dateOfBirth;
        private String gender;
        private String bloodGroup;
        private String address;
        private String classId;
        private String className;
        private String sectionId;
        private String sectionName;
        private LocalDate admissionDate;
        private String status;
        private List<GuardianInfo> guardians;
        private AttendanceSummary attendanceSummary;
        private AcademicPerformanceSummary academicSummary;
        private FinancialSummary financialSummary;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GuardianInfo {
        private String userId;
        private String fullName;
        private String email;
        private String phone;
        private String relationship;
        private Boolean isPrimaryContact;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AttendanceSummary {
        private int totalDays;
        private int presentDays;
        private int absentDays;
        private double attendancePercentage;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AcademicPerformanceSummary {
        private double gpa;
        private String grade;
        private int rank;
        private int totalSubjects;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FinancialSummary {
        private double totalFees;
        private double paidFees;
        private double outstandingBalance;
        private String paymentStatus;
    }
}

