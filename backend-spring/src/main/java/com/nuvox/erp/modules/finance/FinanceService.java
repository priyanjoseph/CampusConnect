package com.nuvox.erp.modules.finance;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FinanceService {

    private final FeeStructureRepository feeStructureRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;

    @Transactional
    public FeeStructure createFeeStructure(String campusId, FinanceDTO.CreateFeeStructureRequest req) {
        FeeStructure fs = FeeStructure.builder()
                .id(UUID.randomUUID().toString())
                .campusId(campusId)
                .academicYearId(req.getAcademicYearId())
                .classId(req.getClassId())
                .name(req.getName())
                .totalAmount(BigDecimal.valueOf(req.getTotalAmount()))
                .dueDate(req.getDueDate())
                .status("ACTIVE")
                .build();
        return feeStructureRepository.save(fs);
    }

    public List<FeeStructure> getFeeStructures(String campusId) {
        return feeStructureRepository.findByCampusId(campusId);
    }

    @Transactional
    public Invoice generateInvoice(FinanceDTO.GenerateInvoiceRequest req) {
        FeeStructure fs = feeStructureRepository.findById(req.getFeeStructureId())
                .orElseThrow(() -> new IllegalArgumentException("Fee structure not found with id: " + req.getFeeStructureId()));

        long invCount = invoiceRepository.count();
        String invNum = String.format("INV-2026-%04d", invCount + 1);

        BigDecimal subtotal = fs.getTotalAmount();
        BigDecimal discount = req.getDiscountAmount() != null ? BigDecimal.valueOf(req.getDiscountAmount()) : BigDecimal.ZERO;
        BigDecimal total = subtotal.subtract(discount);

        Invoice inv = Invoice.builder()
                .id(UUID.randomUUID().toString())
                .invoiceNumber(invNum)
                .studentId(req.getStudentId())
                .feeStructureId(req.getFeeStructureId())
                .subtotal(subtotal)
                .discountAmount(discount)
                .totalAmount(total)
                .paidAmount(BigDecimal.ZERO)
                .balanceAmount(total)
                .dueDate(fs.getDueDate())
                .status("PENDING")
                .build();

        return invoiceRepository.save(inv);
    }

    public List<Invoice> getStudentInvoices(String studentId) {
        return invoiceRepository.findByStudentId(studentId);
    }

    /**
     * Idempotent payment processing adhering to security specifications:
     * Never charges twice if the same transaction reference is provided.
     */
    @Transactional
    public Payment processPayment(FinanceDTO.ProcessPaymentRequest req) {
        // 1. Idempotency Check
        Optional<Payment> existing = paymentRepository.findByTransactionReference(req.getTransactionReference());
        if (existing.isPresent()) {
            return existing.get();
        }

        Invoice inv = invoiceRepository.findById(req.getInvoiceId())
                .orElseThrow(() -> new IllegalArgumentException("Invoice not found with id: " + req.getInvoiceId()));

        BigDecimal paymentAmount = BigDecimal.valueOf(req.getAmount());

        long payCount = paymentRepository.count();
        String receiptNum = String.format("RCP-2026-%04d", payCount + 1);

        Payment payment = Payment.builder()
                .id(UUID.randomUUID().toString())
                .receiptNumber(receiptNum)
                .invoiceId(inv.getId())
                .studentId(inv.getStudentId())
                .payerUserId(req.getPayerUserId())
                .amount(paymentAmount)
                .paymentMethod(req.getPaymentMethod())
                .transactionReference(req.getTransactionReference())
                .status("SUCCESS")
                .reconciled(true)
                .paymentDate(LocalDateTime.now())
                .build();

        payment = paymentRepository.save(payment);

        // Update Invoice balances
        BigDecimal newPaid = inv.getPaidAmount().add(paymentAmount);
        BigDecimal newBalance = inv.getTotalAmount().subtract(newPaid);
        if (newBalance.compareTo(BigDecimal.ZERO) < 0) {
            newBalance = BigDecimal.ZERO;
        }

        inv.setPaidAmount(newPaid);
        inv.setBalanceAmount(newBalance);
        inv.setStatus(newBalance.compareTo(BigDecimal.ZERO) == 0 ? "PAID" : "PARTIALLY_PAID");
        invoiceRepository.save(inv);

        return payment;
    }

    @Transactional
    public Payment reconcilePayment(String paymentId, boolean isReconciled) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new IllegalArgumentException("Payment not found with id: " + paymentId));
        payment.setReconciled(isReconciled);
        return paymentRepository.save(payment);
    }

    public List<Payment> getStudentPayments(String studentId) {
        return paymentRepository.findByStudentId(studentId);
    }
}
