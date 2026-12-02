package com.nuvox.erp.modules.reports;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReportsService {

    public ReportsDTO.AcademicReport getAcademicReport(String campusId) {
        return ReportsDTO.AcademicReport.builder()
                .reportTitle("Academic Performance & Grade Distribution Report")
                .campusId(campusId != null ? campusId : "c-downtown-01")
                .academicYear("2026-2027")
                .summary(Map.of(
                        "total_students_assessed", 240,
                        "average_school_percentage", 82.4,
                        "pass_rate_pct", 98.2,
                        "top_performing_subject", "Computer Science (88.5%)"
                ))
                .gradeDistribution(List.of(
                        Map.of("grade", "A+", "count", 68, "percentage", 28.3),
                        Map.of("grade", "A", "count", 92, "percentage", 38.3),
                        Map.of("grade", "B", "count", 55, "percentage", 22.9),
                        Map.of("grade", "C", "count", 21, "percentage", 8.8),
                        Map.of("grade", "F", "count", 4, "percentage", 1.7)
                ))
                .subjectBenchmarks(List.of(
                        Map.of("subject", "Advanced Mathematics", "average_score", 84.5),
                        Map.of("subject", "Physics & Laboratory", "average_score", 76.2),
                        Map.of("subject", "Chemistry Studies", "average_score", 81.0),
                        Map.of("subject", "Computer Science", "average_score", 88.5)
                ))
                .build();
    }

    public ReportsDTO.FinancialReport getFinancialReport(String campusId) {
        return ReportsDTO.FinancialReport.builder()
                .reportTitle("Institutional Financial Ledger & Revenue Forecast")
                .campusId(campusId != null ? campusId : "c-downtown-01")
                .fiscalPeriod("Q3 2026")
                .totals(Map.of(
                        "gross_billed_fees", 182000.0,
                        "collected_to_date", 154000.0,
                        "outstanding_dues", 28000.0,
                        "collection_rate_pct", 84.6
                ))
                .feeHeadBreakdown(List.of(
                        Map.of("category", "Tuition Fee", "billed", 140000.0, "collected", 122000.0),
                        Map.of("category", "Science Laboratory", "billed", 22000.0, "collected", 18500.0)
                ))
                .operationalExpenses(Map.of(
                        "budget_allocated", 95000.0,
                        "actual_incurred", 88450.0,
                        "favorable_variance", 6550.0
                ))
                .build();
    }

    public ReportsDTO.AdmissionsReport getAdmissionsReport(String campusId) {
        return ReportsDTO.AdmissionsReport.builder()
                .reportTitle("Admissions Funnel & Capacity Analytics")
                .campusId(campusId != null ? campusId : "c-downtown-01")
                .period("AY 2026-2027 Intake")
                .funnel(Map.of(
                        "enquiries_logged", 142,
                        "applications_submitted", 84,
                        "documents_verified", 62,
                        "approved", 52,
                        "enrolled", 48,
                        "conversion_rate_pct", 33.8
                ))
                .gradeDemand(List.of(
                        Map.of("grade", "Grade 8", "enrolled", 10, "capacity", 35),
                        Map.of("grade", "Grade 9", "enrolled", 16, "capacity", 35),
                        Map.of("grade", "Grade 10", "enrolled", 12, "capacity", 40)
                ))
                .build();
    }
}
