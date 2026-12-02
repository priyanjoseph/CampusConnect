package com.nuvox.erp.modules.reports;

import com.nuvox.erp.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/core/reports")
@RequiredArgsConstructor
public class ReportsController {

    private final ReportsService service;

    @GetMapping("/academic")
    public ResponseEntity<ApiResponse<ReportsDTO.AcademicReport>> getAcademicReport(
            @RequestHeader(value = "X-Campus-Id", required = false) String campusId
    ) {
        ReportsDTO.AcademicReport report = service.getAcademicReport(campusId);
        return ResponseEntity.ok(ApiResponse.success(report));
    }

    @GetMapping("/financial")
    public ResponseEntity<ApiResponse<ReportsDTO.FinancialReport>> getFinancialReport(
            @RequestHeader(value = "X-Campus-Id", required = false) String campusId
    ) {
        ReportsDTO.FinancialReport report = service.getFinancialReport(campusId);
        return ResponseEntity.ok(ApiResponse.success(report));
    }

    @GetMapping("/admissions")
    public ResponseEntity<ApiResponse<ReportsDTO.AdmissionsReport>> getAdmissionsReport(
            @RequestHeader(value = "X-Campus-Id", required = false) String campusId
    ) {
        ReportsDTO.AdmissionsReport report = service.getAdmissionsReport(campusId);
        return ResponseEntity.ok(ApiResponse.success(report));
    }
}

