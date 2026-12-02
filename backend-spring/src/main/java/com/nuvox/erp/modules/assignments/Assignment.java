package com.nuvox.erp.modules.assignments;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "assignments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Assignment {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "section_id", length = 36, nullable = false)
    private String sectionId;

    @Column(name = "subject_id", length = 36, nullable = false)
    private String subjectId;

    @Column(name = "teacher_user_id", length = 36, nullable = false)
    private String teacherUserId;

    @Column(length = 200, nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String description;

    @Column(name = "max_marks", nullable = false)
    @Builder.Default
    private BigDecimal maxMarks = BigDecimal.valueOf(100.0);

    @Column(name = "due_date", nullable = false)
    private LocalDateTime dueDate;

    @Column(name = "attachment_url", length = 255)
    private String attachmentUrl;

    @Column(length = 20, nullable = false)
    @Builder.Default
    private String status = "PUBLISHED"; // DRAFT, PUBLISHED, ARCHIVED

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

