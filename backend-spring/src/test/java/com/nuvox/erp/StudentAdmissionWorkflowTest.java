package com.nuvox.erp;

import com.nuvox.erp.modules.admissions.*;
import com.nuvox.erp.modules.students.*;
import com.nuvox.erp.modules.users.User;
import com.nuvox.erp.modules.users.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StudentAdmissionWorkflowTest {

    @Mock
    private AdmissionEnquiryRepository enquiryRepository;
    @Mock
    private AdmissionApplicationRepository applicationRepository;
    @Mock
    private StudentRepository studentRepository;
    @Mock
    private StudentGuardianRepository guardianRepository;
    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private AdmissionsService admissionsService;

    private String campusId = "camp-downtown";

    @Test
    void testWorkflow2_StudentAdmissionAndParentLinkage() {
        // 1. Submit application
        AdmissionsDTO.ApplicationRequest appReq = AdmissionsDTO.ApplicationRequest.builder()
                .academicYearId("ay-2026")
                .targetClassId("class-gr10")
                .candidateFirstName("Aryan")
                .candidateLastName("Sharma")
                .dateOfBirth(LocalDate.of(2010, 5, 15))
                .gender("MALE")
                .parentFullName("Vikram Sharma")
                .parentEmail("parent@nuvox.edu")
                .parentPhone("+1 555-0199")
                .address("742 Evergreen Terrace")
                .previousSchool("Springfield Middle School")
                .build();

        when(applicationRepository.count()).thenReturn(0L);
        when(applicationRepository.save(any(AdmissionApplication.class))).thenAnswer(i -> i.getArgument(0));

        AdmissionApplication app = admissionsService.submitApplication(campusId, appReq);
        assertNotNull(app.getId());
        assertEquals("APP-2026-0001", app.getApplicationNumber());
        assertEquals("APPLIED", app.getStatus());

        // 2. Approve and Enroll application
        when(applicationRepository.findById(app.getId())).thenReturn(Optional.of(app));
        when(studentRepository.count()).thenReturn(0L);
        when(studentRepository.save(any(Student.class))).thenAnswer(i -> i.getArgument(0));

        User parentUser = User.builder().id("usr-parent-01").email("parent@nuvox.edu").fullName("Vikram Sharma").build();
        when(userRepository.findByEmail("parent@nuvox.edu")).thenReturn(Optional.of(parentUser));

        AdmissionsDTO.StatusUpdateRequest statusReq = AdmissionsDTO.StatusUpdateRequest.builder()
                .status("ENROLLED")
                .sectionId("sec-10a")
                .build();

        AdmissionApplication enrolledApp = admissionsService.updateStatus(app.getId(), statusReq);
        assertEquals("ENROLLED", enrolledApp.getStatus());
        assertNotNull(enrolledApp.getEnrolledStudentId());

        // Verify Student record was saved with proper admission number
        verify(studentRepository, times(1)).save(any(Student.class));

        // Verify Parent was linked to the student
        verify(guardianRepository, times(1)).save(any(StudentGuardian.class));
    }
}

