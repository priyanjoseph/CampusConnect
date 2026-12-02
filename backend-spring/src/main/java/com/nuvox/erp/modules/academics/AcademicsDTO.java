package com.nuvox.erp.modules.academics;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

public class AcademicsDTO {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AcademicYearRequest {
        @NotBlank(message = "Year name is required (e.g. 2026-2027)")
        private String name;
        @NotBlank(message = "Year code is required (e.g. AY26-27)")
        private String code;
        @NotNull(message = "Start date is required")
        private LocalDate startDate;
        @NotNull(message = "End date is required")
        private LocalDate endDate;
        private Boolean isCurrent;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ClassRequest {
        @NotBlank(message = "Class name is required (e.g. Grade 10)")
        private String name;
        @NotBlank(message = "Class code is required (e.g. GR10)")
        private String code;
        private Integer displayOrder;
        private List<String> sectionNames; // e.g. ["Section A", "Section B"]
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SubjectRequest {
        @NotBlank(message = "Subject name is required")
        private String name;
        @NotBlank(message = "Subject code is required")
        private String code;
        private String subjectType;
        private Double creditHours;
        private Double passMarks;
        private Double maxMarks;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AllocationRequest {
        @NotBlank(message = "Section ID is required")
        private String sectionId;
        @NotBlank(message = "Subject ID is required")
        private String subjectId;
        @NotBlank(message = "Teacher user ID is required")
        private String teacherUserId;
        private Integer periodsPerWeek;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ClassResponse {
        private String id;
        private String campusId;
        private String name;
        private String code;
        private Integer displayOrder;
        private String status;
        private List<SectionResponse> sections;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SectionResponse {
        private String id;
        private String classId;
        private String name;
        private String code;
        private Integer capacity;
        private String classTeacherUserId;
        private String roomNumber;
    }
}

