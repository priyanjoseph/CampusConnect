package com.nuvox.erp.modules.hr;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SalarySlipRepository extends JpaRepository<SalarySlip, String> {
    List<SalarySlip> findByStaffMemberId(String staffMemberId);
    Optional<SalarySlip> findByStaffMemberIdAndPayrollMonth(String staffMemberId, String payrollMonth);
}

