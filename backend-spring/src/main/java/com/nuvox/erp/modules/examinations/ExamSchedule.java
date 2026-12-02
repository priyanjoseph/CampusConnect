package com.nuvox.erp.modules.examinations;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "exam_schedules")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExamSchedule {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "examination_id", length = 36, nullable = false)
    private String examinationId;

    @Column(name = "class_id", length = 36, nullable = false)
    private String classId;

    @Column(name = "subject_id", length = 36, nullable = false)
    private String subjectId;

    @Column(name = "exam_date", nullable = false)
    private LocalDate examDate;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    @Column(name = "max_marks", nullable = false)
    @Builder.Default
    private BigDecimal maxMarks = BigDecimal.valueOf(100.0);

    @Column(name = "pass_marks", nullable = false)
    @Builder.Default
    private BigDecimal passMarks = BigDecimal.valueOf(40.0);
}

