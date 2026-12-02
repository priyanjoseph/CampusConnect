package com.nuvox.erp.modules.academics;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "class_sections")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClassSection {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "class_id", length = 36, insertable = false, updatable = false)
    private String classId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "class_id", nullable = false)
    @JsonIgnore
    private SchoolClass schoolClass;

    @Column(length = 50, nullable = false)
    private String name;

    @Column(length = 30, nullable = false)
    private String code;

    @Column(nullable = false)
    @Builder.Default
    private Integer capacity = 40;

    @Column(name = "class_teacher_user_id", length = 36)
    private String classTeacherUserId;

    @Column(name = "room_number", length = 50)
    private String roomNumber;

    @Column(length = 20, nullable = false)
    @Builder.Default
    private String status = "ACTIVE";

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

