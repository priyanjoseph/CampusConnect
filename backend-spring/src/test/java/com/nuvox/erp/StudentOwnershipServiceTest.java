package com.nuvox.erp;

import com.nuvox.erp.modules.auth.CurrentUserService;
import com.nuvox.erp.modules.students.Student;
import com.nuvox.erp.modules.students.StudentOwnershipService;
import com.nuvox.erp.modules.students.StudentRepository;
import com.nuvox.erp.modules.users.Role;
import com.nuvox.erp.modules.users.User;
import com.nuvox.erp.modules.users.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StudentOwnershipServiceTest {

    @Mock
    private CurrentUserService currentUserService;
    @Mock
    private StudentRepository studentRepository;
    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private StudentOwnershipService ownershipService;

    private User studentUser(String id, String email) {
        Role studentRole = Role.builder().id("role-student").name("STUDENT").displayName("Student").build();
        return User.builder()
                .id(id)
                .organizationId("org-1")
                .email(email)
                .passwordHash("hash")
                .fullName("Student User")
                .status("ACTIVE")
                .isActive(true)
                .roles(Set.of(studentRole))
                .build();
    }

    private User staffUser(String id, String roleName) {
        Role role = Role.builder().id("role-" + roleName).name(roleName).displayName(roleName).build();
        return User.builder()
                .id(id)
                .organizationId("org-1")
                .email(roleName.toLowerCase() + "@campusconnect.edu")
                .passwordHash("hash")
                .fullName("Staff User")
                .status("ACTIVE")
                .isActive(true)
                .roles(Set.of(role))
                .build();
    }

    private Student studentRecord(String id, String email) {
        return Student.builder()
                .id(id)
                .campusId("camp-1")
                .admissionNumber("ADM-" + id)
                .firstName("Test")
                .lastName("Student")
                .dateOfBirth(LocalDate.of(2012, 5, 10))
                .gender("OTHER")
                .email(email)
                .classId("cls-1")
                .sectionId("sec-1")
                .admissionDate(LocalDate.of(2025, 4, 1))
                .build();
    }

    @Test
    void testExactIdOwnershipSucceedsEvenWithNullEmail() {
        User user = studentUser("stu-exact-01", null);
        Student student = studentRecord("stu-exact-01", null);

        when(studentRepository.findById("stu-exact-01")).thenReturn(Optional.of(student));

        Student resolved = ownershipService.resolveOwnedStudent(user);
        assertEquals("stu-exact-01", resolved.getId());
        verify(studentRepository, never()).findByEmailIgnoreCase(anyString());
    }

    @Test
    void testUniqueCaseInsensitiveEmailOwnershipSucceeds() {
        User user = studentUser("usr-aarav", "Aarav.Patel@CampusConnect.EDU");
        Student student = studentRecord("stu-aarav-99", "aarav.patel@campusconnect.edu");

        when(studentRepository.findById("usr-aarav")).thenReturn(Optional.empty());
        when(userRepository.findAllByEmailIgnoreCase("Aarav.Patel@CampusConnect.EDU")).thenReturn(List.of(user));
        when(studentRepository.findByEmailIgnoreCase("Aarav.Patel@CampusConnect.EDU")).thenReturn(List.of(student));

        Student resolved = ownershipService.resolveOwnedStudent(user);
        assertEquals("stu-aarav-99", resolved.getId());
    }

    @Test
    void testMissingStudentRecordThrowsAccessDenied() {
        User user = studentUser("usr-student", "student@campusconnect.edu");

        when(studentRepository.findById("usr-student")).thenReturn(Optional.empty());
        when(userRepository.findAllByEmailIgnoreCase("student@campusconnect.edu")).thenReturn(List.of(user));
        when(studentRepository.findByEmailIgnoreCase("student@campusconnect.edu")).thenReturn(List.of());

        assertThrows(AccessDeniedException.class, () -> ownershipService.resolveOwnedStudent(user));
    }

    @Test
    void testNullEmailDoesNotEstablishOwnership() {
        User user = studentUser("usr-null-email", null);

        when(studentRepository.findById("usr-null-email")).thenReturn(Optional.empty());

        assertThrows(AccessDeniedException.class, () -> ownershipService.resolveOwnedStudent(user));
        verify(studentRepository, never()).findByEmailIgnoreCase(anyString());
        verify(userRepository, never()).findAllByEmailIgnoreCase(anyString());
    }

    @Test
    void testDuplicateStudentEmailsThrowAccessDenied() {
        User user = studentUser("usr-dup", "shared@campusconnect.edu");
        Student first = studentRecord("stu-01", "shared@campusconnect.edu");
        Student second = studentRecord("stu-02", "SHARED@campusconnect.edu");

        when(studentRepository.findById("usr-dup")).thenReturn(Optional.empty());
        when(userRepository.findAllByEmailIgnoreCase("shared@campusconnect.edu")).thenReturn(List.of(user));
        when(studentRepository.findByEmailIgnoreCase("shared@campusconnect.edu")).thenReturn(List.of(first, second));

        assertThrows(AccessDeniedException.class, () -> ownershipService.resolveOwnedStudent(user));
    }

    @Test
    void testDuplicateUserEmailsThrowAccessDenied() {
        User user1 = studentUser("usr-1", "dup@campusconnect.edu");
        User user2 = studentUser("usr-2", "DUP@campusconnect.edu");

        when(studentRepository.findById("usr-1")).thenReturn(Optional.empty());
        when(userRepository.findAllByEmailIgnoreCase("dup@campusconnect.edu")).thenReturn(List.of(user1, user2));

        assertThrows(AccessDeniedException.class, () -> ownershipService.resolveOwnedStudent(user1));
        verify(studentRepository, never()).findByEmailIgnoreCase(anyString());
    }

    @Test
    void testMismatchedRequestedStudentIdThrowsAccessDenied() {
        User user = studentUser("stu-own-01", "own@campusconnect.edu");
        Student ownStudent = studentRecord("stu-own-01", "own@campusconnect.edu");

        when(currentUserService.getCurrentUser()).thenReturn(user);
        when(studentRepository.findById("stu-own-01")).thenReturn(Optional.of(ownStudent));

        assertEquals("stu-own-01", ownershipService.resolveAuthorizedStudentId("stu-own-01", StudentOwnershipService.ACADEMIC_STAFF_ROLES));
        assertEquals("stu-own-01", ownershipService.resolveAuthorizedStudentId(null, StudentOwnershipService.ACADEMIC_STAFF_ROLES));
        assertThrows(AccessDeniedException.class,
                () -> ownershipService.resolveAuthorizedStudentId("stu-other-02", StudentOwnershipService.ACADEMIC_STAFF_ROLES));
    }

    @Test
    void testStaffAccessPreservedWithoutOwnershipMatch() {
        User teacher = staffUser("usr-teacher", "TEACHER");
        when(currentUserService.getCurrentUser()).thenReturn(teacher);

        assertEquals("stu-any-01",
                ownershipService.resolveAuthorizedStudentId("stu-any-01", StudentOwnershipService.ACADEMIC_STAFF_ROLES));
        verify(studentRepository, never()).findById(anyString());
    }
}
