package com.nuvox.erp.modules.attendance;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

public class AttendanceDTO {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MarkStudentItem {
        @NotBlank(message = "Student ID is required")
        private String studentId;
        @NotBlank(message = "Status is required (PRESENT, ABSENT, LATE, EXCUSED)")
        private String status;
        private String remarks;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BulkMarkRequest {
        @NotBlank(message = "Section ID is required")
        private String sectionId;
        @NotNull(message = "Attendance date is required")
        private LocalDate attendanceDate;
        private Integer periodNumber;
        @NotEmpty(message = "Records list cannot be empty")
        private List<MarkStudentItem> records;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AttendanceStats {
        private String studentId;
        private long totalRecordedDays;
        private long presentDays;
        private long absentDays;
        private long lateDays;
        private double attendancePercentage;
    }
}

