package com.nuvox.erp.modules.teachers;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "staff_members")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StaffMember {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "campus_id", length = 36, nullable = false)
    private String campusId;

    @Column(name = "user_id", length = 36, nullable = false, unique = true)
    private String userId;

    @Column(name = "employee_id", length = 50, nullable = false, unique = true)
    private String employeeId;

    @Column(length = 100, nullable = false)
    private String designation; // e.g. "Senior Physics Faculty", "Registrar"

    @Column(name = "staff_type", length = 30, nullable = false)
    @Builder.Default
    private String staffType = "TEACHING"; // TEACHING, NON_TEACHING, ADMINISTRATIVE, SUPPORT

    @Column(name = "department_id", length = 36)
    private String departmentId;

    @Column(name = "joining_date", nullable = false)
    private LocalDate joiningDate;

    @Column(length = 200)
    private String qualification;

    @Column(length = 150)
    private String specialization;

    @Column(name = "experience_years")
    @Builder.Default
    private BigDecimal experienceYears = BigDecimal.ZERO;

    @Column(name = "basic_salary", nullable = false)
    @Builder.Default
    private BigDecimal basicSalary = BigDecimal.valueOf(50000.00);

    @Column(length = 20, nullable = false)
    @Builder.Default
    private String status = "ACTIVE";

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

