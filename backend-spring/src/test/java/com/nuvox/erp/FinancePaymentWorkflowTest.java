package com.nuvox.erp;

import com.nuvox.erp.modules.finance.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FinancePaymentWorkflowTest {

    @Mock
    private FeeStructureRepository feeStructureRepository;
    @Mock
    private InvoiceRepository invoiceRepository;
    @Mock
    private PaymentRepository paymentRepository;

    @InjectMocks
    private FinanceService financeService;

    @Test
    void testWorkflow9_10_11_FeeStructureInvoicingPaymentAndReconciliation() {
        // 1. Workflow #9: Accounts creates fee structure
        FinanceDTO.CreateFeeStructureRequest fsReq = FinanceDTO.CreateFeeStructureRequest.builder()
                .academicYearId("ay-2026")
                .classId("class-gr10")
                .name("Grade 10 Comprehensive Annual Fee")
                .totalAmount(4500.00)
                .dueDate(LocalDate.of(2026, 11, 30))
                .build();

        when(feeStructureRepository.save(any(FeeStructure.class))).thenAnswer(i -> i.getArgument(0));

        FeeStructure fs = financeService.createFeeStructure("camp-downtown", fsReq);
        assertNotNull(fs.getId());
        assertEquals(BigDecimal.valueOf(4500.0), fs.getTotalAmount());

        // 2. Generate Invoice for Student
        when(feeStructureRepository.findById(fs.getId())).thenReturn(Optional.of(fs));
        when(invoiceRepository.count()).thenReturn(0L);
        when(invoiceRepository.save(any(Invoice.class))).thenAnswer(i -> i.getArgument(0));

        FinanceDTO.GenerateInvoiceRequest invReq = FinanceDTO.GenerateInvoiceRequest.builder()
                .studentId("stu-01")
                .feeStructureId(fs.getId())
                .discountAmount(500.00) // Early bird scholarship
                .build();

        Invoice invoice = financeService.generateInvoice(invReq);
        assertEquals("INV-2026-0001", invoice.getInvoiceNumber());
        assertEquals(BigDecimal.valueOf(4000.0), invoice.getTotalAmount());
        assertEquals(BigDecimal.valueOf(4000.0), invoice.getBalanceAmount());
        assertEquals("PENDING", invoice.getStatus());

        // 3. Workflow #10: Process Payment with Idempotency Key
        when(paymentRepository.findByTransactionReference("TXN-STRIPE-998877")).thenReturn(Optional.empty());
        when(invoiceRepository.findById(invoice.getId())).thenReturn(Optional.of(invoice));
        when(paymentRepository.count()).thenReturn(0L);
        when(paymentRepository.save(any(Payment.class))).thenAnswer(i -> i.getArgument(0));

        FinanceDTO.ProcessPaymentRequest payReq = FinanceDTO.ProcessPaymentRequest.builder()
                .invoiceId(invoice.getId())
                .amount(2500.00)
                .paymentMethod("ONLINE_CARD")
                .transactionReference("TXN-STRIPE-998877")
                .payerUserId("usr-parent-01")
                .build();

        Payment payment = financeService.processPayment(payReq);
        assertNotNull(payment.getId());
        assertEquals("RCP-2026-0001", payment.getReceiptNumber());
        assertEquals("SUCCESS", payment.getStatus());
        assertEquals(BigDecimal.valueOf(2500.0), invoice.getPaidAmount());
        assertEquals(BigDecimal.valueOf(1500.0), invoice.getBalanceAmount());
        assertEquals("PARTIALLY_PAID", invoice.getStatus());

        // 4. Test Idempotency: Repeating payment with same transaction reference returns existing record
        when(paymentRepository.findByTransactionReference("TXN-STRIPE-998877")).thenReturn(Optional.of(payment));
        Payment duplicate = financeService.processPayment(payReq);
        assertEquals(payment.getId(), duplicate.getId());

        // 5. Workflow #11: Accounts verifies and reconciles the payment
        when(paymentRepository.findById(payment.getId())).thenReturn(Optional.of(payment));
        Payment reconciledPayment = financeService.reconcilePayment(payment.getId(), true);
        assertTrue(reconciledPayment.getReconciled());
    }
}

