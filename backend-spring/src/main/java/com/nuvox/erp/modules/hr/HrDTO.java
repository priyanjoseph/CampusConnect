package com.nuvox.erp.modules.hr;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

public class HrDTO {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProcessPayrollRequest {
        @NotBlank(message = "Staff member ID is required")
        private String staffMemberId;
        @NotBlank(message = "Payroll month is required (e.g. 2026-10)")
        private String payrollMonth;
        @NotNull(message = "Basic pay is required")
        private Double basicPay;
        private Double allowances;
        private Double deductions;
        private LocalDate paymentDate;
    }
}

