package com.nuvox.erp.modules.assignments;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class AssignmentDTO {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateAssignmentRequest {
        @NotBlank(message = "Section ID is required")
        private String sectionId;
        @NotBlank(message = "Subject ID is required")
        private String subjectId;
        @NotBlank(message = "Title is required")
        private String title;
        @NotBlank(message = "Description is required")
        private String description;
        private Double maxMarks;
        @NotNull(message = "Due date is required")
        private LocalDateTime dueDate;
        private String attachmentUrl;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SubmitHomeworkRequest {
        @NotBlank(message = "Student ID is required")
        private String studentId;
        private String submissionText;
        private String fileAttachmentUrl;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GradeSubmissionRequest {
        @NotNull(message = "Obtained marks is required")
        private Double obtainedMarks;
        private String teacherFeedback;
    }
}

