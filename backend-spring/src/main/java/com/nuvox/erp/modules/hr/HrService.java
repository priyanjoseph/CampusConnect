package com.nuvox.erp.modules.hr;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class HrService {

    private final SalarySlipRepository salarySlipRepository;

    @Transactional
    public SalarySlip processSalary(HrDTO.ProcessPayrollRequest req) {
        BigDecimal basic = BigDecimal.valueOf(req.getBasicPay());
        BigDecimal allowances = req.getAllowances() != null ? BigDecimal.valueOf(req.getAllowances()) : BigDecimal.ZERO;
        BigDecimal deductions = req.getDeductions() != null ? BigDecimal.valueOf(req.getDeductions()) : BigDecimal.ZERO;
        BigDecimal net = basic.add(allowances).subtract(deductions);

        SalarySlip slip = salarySlipRepository.findByStaffMemberIdAndPayrollMonth(req.getStaffMemberId(), req.getPayrollMonth())
                .orElseGet(() -> SalarySlip.builder()
                        .id(UUID.randomUUID().toString())
                        .staffMemberId(req.getStaffMemberId())
                        .payrollMonth(req.getPayrollMonth())
                        .build());

        slip.setBasicPay(basic);
        slip.setTotalAllowances(allowances);
        slip.setTotalDeductions(deductions);
        slip.setNetSalary(net);
        slip.setPaymentStatus("PAID");
        slip.setPaymentDate(req.getPaymentDate() != null ? req.getPaymentDate() : LocalDate.now());

        return salarySlipRepository.save(slip);
    }

    public List<SalarySlip> getStaffSalarySlips(String staffMemberId) {
        return salarySlipRepository.findByStaffMemberId(staffMemberId);
    }
}
