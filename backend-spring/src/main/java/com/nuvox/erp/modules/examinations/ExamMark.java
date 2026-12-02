package com.nuvox.erp.modules.examinations;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "exam_marks")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExamMark {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "exam_schedule_id", length = 36, nullable = false)
    private String examScheduleId;

    @Column(name = "student_id", length = 36, nullable = false)
    private String studentId;

    @Column(name = "marks_obtained", nullable = false)
    private BigDecimal marksObtained;

    @Column(length = 10)
    private String grade;

    @Column(name = "is_absent", nullable = false)
    @Builder.Default
    private Boolean isAbsent = false;

    @Column(length = 255)
    private String remarks;

    @Column(name = "entered_by_user_id", length = 36, nullable = false)
    private String enteredByUserId;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

