package com.nuvox.erp.modules.examinations;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public class ExaminationDTO {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateExamRequest {
        @NotBlank(message = "Academic year is required")
        private String academicYearId;
        @NotBlank(message = "Exam name is required (e.g. Midterm Exams 2026)")
        private String name;
        @NotBlank(message = "Exam code is required (e.g. MID26)")
        private String code;
        private String examType;
        @NotNull(message = "Start date is required")
        private LocalDate startDate;
        @NotNull(message = "End date is required")
        private LocalDate endDate;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AddScheduleRequest {
        @NotBlank(message = "Class ID is required")
        private String classId;
        @NotBlank(message = "Subject ID is required")
        private String subjectId;
        @NotNull(message = "Exam date is required")
        private LocalDate examDate;
        @NotNull(message = "Start time is required")
        private LocalTime startTime;
        @NotNull(message = "End time is required")
        private LocalTime endTime;
        private Double maxMarks;
        private Double passMarks;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StudentMarkEntry {
        @NotBlank(message = "Student ID is required")
        private String studentId;
        @NotNull(message = "Marks obtained is required")
        private Double marksObtained;
        private Boolean isAbsent;
        private String remarks;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BulkMarksEntryRequest {
        @NotEmpty(message = "Marks list cannot be empty")
        private List<StudentMarkEntry> marks;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StudentReportCardItem {
        private String examName;
        private String subjectId;
        private String subjectName;
        private double marksObtained;
        private double maxMarks;
        private String grade;
        private boolean isAbsent;
    }
}

