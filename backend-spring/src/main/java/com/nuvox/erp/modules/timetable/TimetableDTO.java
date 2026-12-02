package com.nuvox.erp.modules.timetable;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalTime;
import java.util.List;

public class TimetableDTO {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateTimetableRequest {
        @NotBlank(message = "Academic year is required")
        private String academicYearId;
        @NotBlank(message = "Title is required (e.g. Master Schedule Fall 2026)")
        private String title;
        private String termId;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AddSlotRequest {
        @NotBlank(message = "Section is required")
        private String sectionId;
        @NotBlank(message = "Subject is required")
        private String subjectId;
        @NotBlank(message = "Teacher is required")
        private String teacherUserId;
        private String roomId;
        @NotBlank(message = "Day is required")
        private String dayOfWeek; // MONDAY..FRIDAY
        @NotNull(message = "Period number is required")
        private Integer periodNumber;
        @NotNull(message = "Start time is required")
        private LocalTime startTime;
        @NotNull(message = "End time is required")
        private LocalTime endTime;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SlotResponse {
        private String id;
        private String sectionId;
        private String subjectId;
        private String teacherUserId;
        private String roomId;
        private String dayOfWeek;
        private Integer periodNumber;
        private LocalTime startTime;
        private LocalTime endTime;
    }
}

