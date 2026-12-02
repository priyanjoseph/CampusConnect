package com.nuvox.erp.modules.attendance;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "student_attendances")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentAttendance {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "student_id", length = 36, nullable = false)
    private String studentId;

    @Column(name = "section_id", length = 36, nullable = false)
    private String sectionId;

    @Column(name = "attendance_date", nullable = false)
    private LocalDate attendanceDate;

    @Column(length = 20, nullable = false)
    private String status; // PRESENT, ABSENT, LATE, HALF_DAY, EXCUSED

    @Column(name = "period_number")
    private Integer periodNumber; // null for daily whole-day attendance

    @Column(length = 255)
    private String remarks;

    @Column(name = "recorded_by_user_id", length = 36, nullable = false)
    private String recordedByUserId;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

