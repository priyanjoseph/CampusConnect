package com.nuvox.erp.modules.academics;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "subject_allocations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SubjectAllocation {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "section_id", length = 36, nullable = false)
    private String sectionId;

    @Column(name = "subject_id", length = 36, nullable = false)
    private String subjectId;

    @Column(name = "teacher_user_id", length = 36, nullable = false)
    private String teacherUserId;

    @Column(name = "periods_per_week", nullable = false)
    @Builder.Default
    private Integer periodsPerWeek = 5;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

