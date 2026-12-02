package com.nuvox.erp.modules.finance;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

public class FinanceDTO {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateFeeStructureRequest {
        @NotBlank(message = "Academic year is required")
        private String academicYearId;
        @NotBlank(message = "Class ID is required")
        private String classId;
        @NotBlank(message = "Structure name is required")
        private String name;
        @NotNull(message = "Total fee amount is required")
        private Double totalAmount;
        @NotNull(message = "Due date is required")
        private LocalDate dueDate;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GenerateInvoiceRequest {
        @NotBlank(message = "Student ID is required")
        private String studentId;
        @NotBlank(message = "Fee structure ID is required")
        private String feeStructureId;
        private Double discountAmount;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProcessPaymentRequest {
        @NotBlank(message = "Invoice ID is required")
        private String invoiceId;
        @NotNull(message = "Payment amount is required")
        private Double amount;
        @NotBlank(message = "Payment method is required")
        private String paymentMethod;
        @NotBlank(message = "Transaction reference / idempotency key is required")
        private String transactionReference;
        private String payerUserId;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReconcileRequest {
        private Boolean reconciled;
        private String remarks;
    }
}

