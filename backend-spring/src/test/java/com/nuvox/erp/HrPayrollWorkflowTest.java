package com.nuvox.erp;

import com.nuvox.erp.modules.hr.*;
import com.nuvox.erp.modules.teachers.*;
import com.nuvox.erp.modules.users.User;
import com.nuvox.erp.modules.users.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class HrPayrollWorkflowTest {

    @Mock
    private StaffMemberRepository staffRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private SalarySlipRepository salarySlipRepository;

    @InjectMocks
    private StaffService staffService;

    @InjectMocks
    private HrService hrService;

    @Test
    void testWorkflow12_HrCreatesStaffRecordAndProcessesPayroll() {
        // 1. HR onboards teacher
        StaffDTO.CreateRequest staffReq = StaffDTO.CreateRequest.builder()
                .email("sarah.jenkins@nuvox.edu")
                .fullName("Dr. Sarah Jenkins")
                .designation("Head of Science")
                .staffType("TEACHING")
                .qualification("Ph.D. in Physics")
                .experienceYears(12.0)
                .basicSalary(75000.00)
                .build();

        User mockUser = User.builder().id("usr-sarah").email("sarah.jenkins@nuvox.edu").fullName("Dr. Sarah Jenkins").build();
        when(userRepository.findByEmail("sarah.jenkins@nuvox.edu")).thenReturn(Optional.of(mockUser));
        when(staffRepository.count()).thenReturn(0L);
        when(staffRepository.save(any(StaffMember.class))).thenAnswer(i -> i.getArgument(0));

        StaffDTO.Response staffResp = staffService.createStaffMember("camp-downtown", staffReq);
        assertNotNull(staffResp.getId());
        assertEquals("EMP-2026-0001", staffResp.getEmployeeId());
        assertEquals("Head of Science", staffResp.getDesignation());

        // 2. HR processes monthly payroll (Basic $75,000 + Allowances $10,000 - Deductions $5,000 = Net $80,000)
        HrDTO.ProcessPayrollRequest payrollReq = HrDTO.ProcessPayrollRequest.builder()
                .staffMemberId(staffResp.getId())
                .payrollMonth("2026-10")
                .basicPay(75000.00)
                .allowances(10000.00)
                .deductions(5000.00)
                .paymentDate(LocalDate.of(2026, 10, 31))
                .build();

        when(salarySlipRepository.findByStaffMemberIdAndPayrollMonth(staffResp.getId(), "2026-10"))
                .thenReturn(Optional.empty());
        when(salarySlipRepository.save(any(SalarySlip.class))).thenAnswer(i -> i.getArgument(0));

        SalarySlip slip = hrService.processSalary(payrollReq);
        assertNotNull(slip.getId());
        assertEquals(BigDecimal.valueOf(75000.0), slip.getBasicPay());
        assertEquals(BigDecimal.valueOf(10000.0), slip.getTotalAllowances());
        assertEquals(BigDecimal.valueOf(5000.0), slip.getTotalDeductions());
        assertEquals(BigDecimal.valueOf(80000.0), slip.getNetSalary());
        assertEquals("PAID", slip.getPaymentStatus());
    }
}

