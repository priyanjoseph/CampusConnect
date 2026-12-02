package com.nuvox.erp.modules.assignments;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "assignment_submissions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AssignmentSubmission {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "assignment_id", length = 36, nullable = false)
    private String assignmentId;

    @Column(name = "student_id", length = 36, nullable = false)
    private String studentId;

    @Column(name = "submission_date", nullable = false)
    @Builder.Default
    private LocalDateTime submissionDate = LocalDateTime.now();

    @Column(name = "submission_text", columnDefinition = "TEXT")
    private String submissionText;

    @Column(name = "file_attachment_url", length = 255)
    private String fileAttachmentUrl;

    @Column(length = 30, nullable = false)
    @Builder.Default
    private String status = "SUBMITTED"; // SUBMITTED, GRADED, RESUBMITTED, LATE

    @Column(name = "obtained_marks")
    private BigDecimal obtainedMarks;

    @Column(name = "teacher_feedback", columnDefinition = "TEXT")
    private String teacherFeedback;

    @Column(name = "graded_by_user_id", length = 36)
    private String gradedByUserId;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

