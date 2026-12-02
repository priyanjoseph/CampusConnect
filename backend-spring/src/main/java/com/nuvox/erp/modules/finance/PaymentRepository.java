package com.nuvox.erp.modules.finance;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, String> {
    List<Payment> findByStudentId(String studentId);
    List<Payment> findByInvoiceId(String invoiceId);
    Optional<Payment> findByTransactionReference(String transactionReference);
    Optional<Payment> findByReceiptNumber(String receiptNumber);
}

