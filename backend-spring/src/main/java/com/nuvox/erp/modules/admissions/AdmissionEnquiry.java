package com.nuvox.erp.modules.admissions;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "admission_enquiries")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdmissionEnquiry {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "campus_id", length = 36, nullable = false)
    private String campusId;

    @Column(name = "candidate_name", length = 150, nullable = false)
    private String candidateName;

    @Column(name = "parent_name", length = 150, nullable = false)
    private String parentName;

    @Column(length = 120, nullable = false)
    private String email;

    @Column(length = 30, nullable = false)
    private String phone;

    @Column(name = "grade_applying", length = 50, nullable = false)
    private String gradeApplying;

    @Column(length = 50)
    @Builder.Default
    private String source = "WEBSITE";

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(length = 30, nullable = false)
    @Builder.Default
    private String status = "NEW"; // NEW, CONTACTED, CONVERTED_TO_APP, CLOSED

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

