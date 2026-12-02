package com.nuvox.erp.modules.teachers;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

public class StaffDTO {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateRequest {
        @NotBlank(message = "Email is required")
        @Email(message = "Valid email is required")
        private String email;
        @NotBlank(message = "Full name is required")
        private String fullName;
        private String phone;
        @NotBlank(message = "Designation is required")
        private String designation;
        private String staffType; // TEACHING, NON_TEACHING
        private String departmentId;
        private LocalDate joiningDate;
        private String qualification;
        private String specialization;
        private Double experienceYears;
        private Double basicSalary;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Response {
        private String id;
        private String campusId;
        private String userId;
        private String employeeId;
        private String fullName;
        private String email;
        private String phone;
        private String designation;
        private String staffType;
        private String departmentId;
        private LocalDate joiningDate;
        private String qualification;
        private String specialization;
        private BigDecimal experienceYears;
        private BigDecimal basicSalary;
        private String status;
    }
}

