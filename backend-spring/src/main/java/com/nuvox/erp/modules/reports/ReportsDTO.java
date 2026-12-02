package com.nuvox.erp.modules.reports;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

public class ReportsDTO {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AcademicReport {
        private String reportTitle;
        private String campusId;
        private String academicYear;
        private Map<String, Object> summary;
        private List<Map<String, Object>> gradeDistribution;
        private List<Map<String, Object>> subjectBenchmarks;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class FinancialReport {
        private String reportTitle;
        private String campusId;
        private String fiscalPeriod;
        private Map<String, Object> totals;
        private List<Map<String, Object>> feeHeadBreakdown;
        private Map<String, Object> operationalExpenses;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AdmissionsReport {
        private String reportTitle;
        private String campusId;
        private String period;
        private Map<String, Object> funnel;
        private List<Map<String, Object>> gradeDemand;
    }
}

