package com.nuvox.erp.modules.students;

import jakarta.persistence.*;
import lombok.*;
import java.io.Serializable;
import java.time.LocalDateTime;

@Entity
@Table(name = "student_guardians")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@IdClass(StudentGuardian.StudentGuardianId.class)
public class StudentGuardian {

    @Id
    @Column(name = "student_id", length = 36)
    private String studentId;

    @Id
    @Column(name = "guardian_user_id", length = 36)
    private String guardianUserId;

    @Column(length = 50, nullable = false)
    @Builder.Default
    private String relationship = "PARENT"; // FATHER, MOTHER, LEGAL_GUARDIAN

    @Column(name = "is_primary_contact", nullable = false)
    @Builder.Default
    private Boolean isPrimaryContact = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StudentGuardianId implements Serializable {
        private String studentId;
        private String guardianUserId;
    }
}

