package com.nuvox.erp.modules.hr;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "salary_slips")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalarySlip {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "staff_member_id", length = 36, nullable = false)
    private String staffMemberId;

    @Column(name = "payroll_month", length = 20, nullable = false)
    private String payrollMonth; // e.g. "2026-10"

    @Column(name = "basic_pay", nullable = false)
    private BigDecimal basicPay;

    @Column(name = "total_allowances", nullable = false)
    @Builder.Default
    private BigDecimal totalAllowances = BigDecimal.ZERO;

    @Column(name = "total_deductions", nullable = false)
    @Builder.Default
    private BigDecimal totalDeductions = BigDecimal.ZERO;

    @Column(name = "net_salary", nullable = false)
    private BigDecimal netSalary;

    @Column(name = "payment_status", length = 30, nullable = false)
    @Builder.Default
    private String paymentStatus = "PAID"; // PENDING, APPROVED, PAID

    @Column(name = "payment_date")
    private LocalDate paymentDate;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

