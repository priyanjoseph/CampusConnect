package com.nuvox.erp.modules.finance;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Payment {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "receipt_number", length = 50, unique = true, nullable = false)
    private String receiptNumber;

    @Column(name = "invoice_id", length = 36, nullable = false)
    private String invoiceId;

    @Column(name = "student_id", length = 36, nullable = false)
    private String studentId;

    @Column(name = "payer_user_id", length = 36)
    private String payerUserId;

    @Column(nullable = false)
    private BigDecimal amount;

    @Column(name = "payment_method", length = 50, nullable = false)
    @Builder.Default
    private String paymentMethod = "ONLINE_CARD"; // ONLINE_CARD, UPI, NET_BANKING, CASH, CHEQUE

    @Column(name = "transaction_reference", length = 100, unique = true, nullable = false)
    private String transactionReference; // Idempotency key from gateway

    @Column(length = 30, nullable = false)
    @Builder.Default
    private String status = "SUCCESS"; // INITIATED, SUCCESS, FAILED, REFUNDED

    @Column(nullable = false)
    @Builder.Default
    private Boolean reconciled = true;

    @Column(name = "payment_date", nullable = false)
    @Builder.Default
    private LocalDateTime paymentDate = LocalDateTime.now();
}

