package com.nuvox.erp.modules.teachers;

import com.nuvox.erp.modules.users.Role;
import com.nuvox.erp.modules.users.User;
import com.nuvox.erp.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StaffService {

    private static final String TEMP_PASSWORD_CHARSET =
            "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-";
    private static final int TEMP_PASSWORD_LENGTH = 24;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final StaffMemberRepository staffRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public StaffDTO.Response createStaffMember(String campusId, StaffDTO.CreateRequest req) {
        // Check or create user
        User user = userRepository.findByEmail(req.getEmail()).orElseGet(() -> {
            String temporaryPassword = generateTemporaryPassword();
            User newUser = User.builder()
                    .id(UUID.randomUUID().toString())
                    .organizationId("org-nuvox-corp")
                    .email(req.getEmail())
                    .fullName(req.getFullName())
                    .phone(req.getPhone())
                    .passwordHash(passwordEncoder.encode(temporaryPassword))
                    .defaultCampusId(campusId)
                    .isActive(true)
                    .mustChangePassword(true)
                    .status("ACTIVE")
                    .build();
            return userRepository.save(newUser);
        });

        long count = staffRepository.count();
        String empId = String.format("EMP-2026-%04d", count + 1);

        StaffMember sm = StaffMember.builder()
                .id(UUID.randomUUID().toString())
                .campusId(campusId)
                .userId(user.getId())
                .employeeId(empId)
                .designation(req.getDesignation())
                .staffType(req.getStaffType() != null ? req.getStaffType() : "TEACHING")
                .departmentId(req.getDepartmentId())
                .joiningDate(req.getJoiningDate() != null ? req.getJoiningDate() : LocalDate.now())
                .qualification(req.getQualification())
                .specialization(req.getSpecialization())
                .experienceYears(req.getExperienceYears() != null ? BigDecimal.valueOf(req.getExperienceYears()) : BigDecimal.ZERO)
                .basicSalary(req.getBasicSalary() != null ? BigDecimal.valueOf(req.getBasicSalary()) : BigDecimal.valueOf(50000.00))
                .status("ACTIVE")
                .build();

        sm = staffRepository.save(sm);
        return mapToResponse(sm, user);
    }

    public List<StaffDTO.Response> getStaffMembers(String campusId) {
        return staffRepository.findByCampusId(campusId).stream()
                .map(sm -> {
                    User u = userRepository.findById(sm.getUserId()).orElse(null);
                    return mapToResponse(sm, u);
                })
                .collect(Collectors.toList());
    }

    public StaffDTO.Response getStaffById(String id) {
        StaffMember sm = staffRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Staff member not found with id: " + id));
        User u = userRepository.findById(sm.getUserId()).orElse(null);
        return mapToResponse(sm, u);
    }

    public StaffDTO.Response getStaffByUserId(String userId) {
        StaffMember sm = staffRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("Staff member not found for user: " + userId));
        User u = userRepository.findById(userId).orElse(null);
        return mapToResponse(sm, u);
    }

    private StaffDTO.Response mapToResponse(StaffMember sm, User u) {
        return StaffDTO.Response.builder()
                .id(sm.getId())
                .campusId(sm.getCampusId())
                .userId(sm.getUserId())
                .employeeId(sm.getEmployeeId())
                .fullName(u != null ? u.getFullName() : "Staff Member")
                .email(u != null ? u.getEmail() : "")
                .phone(u != null ? u.getPhone() : "")
                .designation(sm.getDesignation())
                .staffType(sm.getStaffType())
                .departmentId(sm.getDepartmentId())
                .joiningDate(sm.getJoiningDate())
                .qualification(sm.getQualification())
                .specialization(sm.getSpecialization())
                .experienceYears(sm.getExperienceYears())
                .basicSalary(sm.getBasicSalary())
                .status(sm.getStatus())
                .build();
    }

    private String generateTemporaryPassword() {
        StringBuilder password = new StringBuilder(TEMP_PASSWORD_LENGTH);
        for (int i = 0; i < TEMP_PASSWORD_LENGTH; i++) {
            int idx = SECURE_RANDOM.nextInt(TEMP_PASSWORD_CHARSET.length());
            password.append(TEMP_PASSWORD_CHARSET.charAt(idx));
        }
        return password.toString();
    }
}

