package com.nuvox.erp.modules.finance;

import com.nuvox.erp.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/finance")
@RequiredArgsConstructor
@Tag(name = "Finance & Fees", description = "Tuition structures, invoicing, online payments, receipts & reconciliation")
public class FinanceController {

    private final FinanceService financeService;

    @GetMapping("/structures")
    @Operation(summary = "List fee structures for campus")
    public ResponseEntity<ApiResponse<List<FeeStructure>>> listStructures(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId) {
        return ResponseEntity.ok(ApiResponse.success(financeService.getFeeStructures(campusId)));
    }

    @PostMapping("/structures")
    @Operation(summary = "Create fee structure for academic class")
    public ResponseEntity<ApiResponse<FeeStructure>> createStructure(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId,
            @Valid @RequestBody FinanceDTO.CreateFeeStructureRequest req) {
        FeeStructure fs = financeService.createFeeStructure(campusId, req);
        return new ResponseEntity<>(ApiResponse.success("Fee structure created", fs), HttpStatus.CREATED);
    }

    @PostMapping("/invoices")
    @Operation(summary = "Generate student fee invoice")
    public ResponseEntity<ApiResponse<Invoice>> generateInvoice(@Valid @RequestBody FinanceDTO.GenerateInvoiceRequest req) {
        Invoice inv = financeService.generateInvoice(req);
        return new ResponseEntity<>(ApiResponse.success("Invoice generated successfully", inv), HttpStatus.CREATED);
    }

    @GetMapping("/students/{studentId}/invoices")
    @Operation(summary = "Get all invoices for a student")
    public ResponseEntity<ApiResponse<List<Invoice>>> getStudentInvoices(@PathVariable String studentId) {
        return ResponseEntity.ok(ApiResponse.success(financeService.getStudentInvoices(studentId)));
    }

    @PostMapping("/payments")
    @Operation(summary = "Process fee payment with gateway idempotency check")
    public ResponseEntity<ApiResponse<Payment>> processPayment(@Valid @RequestBody FinanceDTO.ProcessPaymentRequest req) {
        Payment payment = financeService.processPayment(req);
        return new ResponseEntity<>(ApiResponse.success("Payment processed successfully", payment), HttpStatus.CREATED);
    }

    @PatchMapping("/payments/{paymentId}/reconcile")
    @Operation(summary = "Reconcile fee payment by accounts department")
    public ResponseEntity<ApiResponse<Payment>> reconcilePayment(
            @PathVariable String paymentId,
            @RequestBody FinanceDTO.ReconcileRequest req) {
        Payment payment = financeService.reconcilePayment(paymentId, Boolean.TRUE.equals(req.getReconciled()));
        return ResponseEntity.ok(ApiResponse.success("Payment reconciled", payment));
    }

    @GetMapping("/students/{studentId}/payments")
    @Operation(summary = "Get payment history and receipts for a student")
    public ResponseEntity<ApiResponse<List<Payment>>> getStudentPayments(@PathVariable String studentId) {
        return ResponseEntity.ok(ApiResponse.success(financeService.getStudentPayments(studentId)));
    }
}

