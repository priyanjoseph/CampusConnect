package com.nuvox.erp.modules.finance;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "invoices")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Invoice {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "invoice_number", length = 50, unique = true, nullable = false)
    private String invoiceNumber;

    @Column(name = "student_id", length = 36, nullable = false)
    private String studentId;

    @Column(name = "fee_structure_id", length = 36, nullable = false)
    private String feeStructureId;

    @Column(nullable = false)
    private BigDecimal subtotal;

    @Column(name = "discount_amount", nullable = false)
    @Builder.Default
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @Column(name = "late_fee", nullable = false)
    @Builder.Default
    private BigDecimal lateFee = BigDecimal.ZERO;

    @Column(name = "total_amount", nullable = false)
    private BigDecimal totalAmount;

    @Column(name = "paid_amount", nullable = false)
    @Builder.Default
    private BigDecimal paidAmount = BigDecimal.ZERO;

    @Column(name = "balance_amount", nullable = false)
    private BigDecimal balanceAmount;

    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;

    @Column(length = 30, nullable = false)
    @Builder.Default
    private String status = "PENDING"; // PENDING, PARTIALLY_PAID, PAID, OVERDUE, CANCELLED

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();
}

