package com.nuvox.erp.modules.students;

import com.nuvox.erp.modules.auth.CurrentUserService;
import com.nuvox.erp.modules.auth.RoleConstants;
import com.nuvox.erp.modules.users.User;
import com.nuvox.erp.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Optional;
import java.util.Set;

/**
 * Resolves and enforces student record ownership strictly without implicit or ambiguous linking.
 */
@Service
@RequiredArgsConstructor
public class StudentOwnershipService {

    public static final Set<String> ACADEMIC_STAFF_ROLES = Set.of(
            "SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER"
    );

    public static final Set<String> FINANCE_STAFF_ROLES = Set.of(
            "SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"
    );

    public static final Set<String> ALL_STAFF_ROLES = Set.of(
            "SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "ACCOUNTANT"
    );

    private final CurrentUserService currentUserService;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;

    public Student resolveOwnedStudent() {
        return resolveOwnedStudent(currentUserService.getCurrentUser());
    }

    public Student resolveOwnedStudent(User currentUser) {
        if (currentUser == null || !StringUtils.hasText(currentUser.getId())) {
            throw new AccessDeniedException("Student ownership could not be verified");
        }

        List<Student> userIdMatches = studentRepository.findByUserId(currentUser.getId());
        if (userIdMatches.size() > 1) {
            throw new AccessDeniedException("Student ownership could not be uniquely verified");
        }
        if (userIdMatches.size() == 1) {
            return userIdMatches.get(0);
        }

        Optional<Student> exactMatch = studentRepository.findById(currentUser.getId());
        if (exactMatch.isPresent()) {
            return exactMatch.get();
        }

        String rawEmail = currentUser.getEmail();
        if (!StringUtils.hasText(rawEmail)) {
            throw new AccessDeniedException("Student ownership could not be verified");
        }
        String normalizedEmail = rawEmail.trim();

        List<User> matchingUsers = userRepository.findAllByEmailIgnoreCase(normalizedEmail);
        if (matchingUsers.size() != 1 || !currentUser.getId().equals(matchingUsers.get(0).getId())) {
            throw new AccessDeniedException("Student user identity is not uniquely verified");
        }

        List<Student> matchingStudents = studentRepository.findByEmailIgnoreCase(normalizedEmail).stream()
                .filter(student -> student != null
                        && StringUtils.hasText(student.getEmail())
                        && student.getEmail().trim().equalsIgnoreCase(normalizedEmail))
                .toList();

        if (matchingStudents.size() != 1) {
            throw new AccessDeniedException("Student ownership could not be uniquely verified");
        }

        return matchingStudents.get(0);
    }

    public String resolveAuthorizedStudentId(String requestedStudentId, Set<String> allowedStaffRoles) {
        User currentUser = currentUserService.getCurrentUser();
        if (hasAnyAllowedStaffRole(currentUser, allowedStaffRoles)) {
            if (!StringUtils.hasText(requestedStudentId)) {
                throw new IllegalArgumentException("Student ID is required");
            }
            return requestedStudentId.trim();
        }

        Student ownedStudent = resolveOwnedStudent(currentUser);
        if (StringUtils.hasText(requestedStudentId) && !ownedStudent.getId().equals(requestedStudentId.trim())) {
            throw new AccessDeniedException("Access denied for requested student record");
        }
        return ownedStudent.getId();
    }

    public boolean isStaffCaller(Set<String> allowedStaffRoles) {
        return hasAnyAllowedStaffRole(currentUserService.getCurrentUser(), allowedStaffRoles);
    }

    private boolean hasAnyAllowedStaffRole(User user, Set<String> allowedStaffRoles) {
        if (allowedStaffRoles == null || allowedStaffRoles.isEmpty()) {
            return false;
        }
        for (String role : RoleConstants.extractActiveRoles(user)) {
            if (allowedStaffRoles.contains(role)) {
                return true;
            }
        }
        return false;
    }
}
