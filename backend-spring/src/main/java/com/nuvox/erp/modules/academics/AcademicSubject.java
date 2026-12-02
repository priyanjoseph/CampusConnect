package com.nuvox.erp.modules.academics;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "academic_subjects")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AcademicSubject {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "campus_id", length = 36, nullable = false)
    private String campusId;

    @Column(name = "department_id", length = 36)
    private String departmentId;

    @Column(length = 100, nullable = false)
    private String name;

    @Column(length = 30, nullable = false)
    private String code;

    @Column(name = "subject_type", length = 30, nullable = false)
    @Builder.Default
    private String subjectType = "THEORY";

    @Column(name = "credit_hours")
    @Builder.Default
    private BigDecimal creditHours = BigDecimal.valueOf(4.0);

    @Column(name = "pass_marks")
    @Builder.Default
    private BigDecimal passMarks = BigDecimal.valueOf(40.0);

    @Column(name = "max_marks")
    @Builder.Default
    private BigDecimal maxMarks = BigDecimal.valueOf(100.0);

    @Column(length = 20, nullable = false)
    @Builder.Default
    private String status = "ACTIVE";

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

