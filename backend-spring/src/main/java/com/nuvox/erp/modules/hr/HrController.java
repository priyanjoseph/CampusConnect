package com.nuvox.erp.modules.hr;

import com.nuvox.erp.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/hr")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT')")
@Tag(name = "HR & Payroll", description = "Staff payroll disbursement, allowances, deductions and salary slips")
public class HrController {

    private final HrService hrService;

    @PostMapping("/payroll/process")
    @Operation(summary = "Process monthly staff salary and generate payslip")
    public ResponseEntity<ApiResponse<SalarySlip>> processPayroll(@Valid @RequestBody HrDTO.ProcessPayrollRequest req) {
        SalarySlip slip = hrService.processSalary(req);
        return new ResponseEntity<>(ApiResponse.success("Payroll processed successfully", slip), HttpStatus.CREATED);
    }

    @GetMapping("/staff/{staffMemberId}/payslips")
    @Operation(summary = "Get historical salary slips for staff member")
    public ResponseEntity<ApiResponse<List<SalarySlip>>> getPayslips(@PathVariable String staffMemberId) {
        return ResponseEntity.ok(ApiResponse.success(hrService.getStaffSalarySlips(staffMemberId)));
    }
}

