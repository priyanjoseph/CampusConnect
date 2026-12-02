package com.nuvox.erp.modules.students;

import com.nuvox.erp.modules.academics.ClassSection;
import com.nuvox.erp.modules.academics.ClassSectionRepository;
import com.nuvox.erp.modules.academics.SchoolClass;
import com.nuvox.erp.modules.academics.SchoolClassRepository;
import com.nuvox.erp.modules.users.User;
import com.nuvox.erp.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StudentService {

    private final StudentRepository studentRepository;
    private final StudentGuardianRepository guardianRepository;
    private final SchoolClassRepository classRepository;
    private final ClassSectionRepository sectionRepository;
    private final UserRepository userRepository;

    @Transactional
    public Student createStudent(String campusId, StudentDTO.CreateRequest req) {
        long count = studentRepository.count();
        String admNumber = String.format("ADM-2026-%04d", count + 1);

        Student student = Student.builder()
                .id(UUID.randomUUID().toString())
                .campusId(campusId)
                .admissionNumber(admNumber)
                .rollNumber(String.valueOf(count + 1))
                .firstName(req.getFirstName())
                .lastName(req.getLastName())
                .dateOfBirth(req.getDateOfBirth())
                .gender(req.getGender())
                .bloodGroup(req.getBloodGroup())
                .email(req.getEmail())
                .phone(req.getPhone())
                .address(req.getAddress())
                .classId(req.getClassId())
                .sectionId(req.getSectionId())
                .admissionDate(LocalDate.now())
                .emergencyContactName(req.getEmergencyContactName())
                .emergencyContactPhone(req.getEmergencyContactPhone())
                .status("ACTIVE")
                .build();

        student = studentRepository.save(student);

        if (req.getGuardianUserId() != null) {
            linkGuardianToStudent(student.getId(), req.getGuardianUserId(), req.getRelationship() != null ? req.getRelationship() : "PARENT");
        }

        return student;
    }

    @Transactional
    public void linkGuardianToStudent(String studentId, String guardianUserId, String relationship) {
        StudentGuardian sg = StudentGuardian.builder()
                .studentId(studentId)
                .guardianUserId(guardianUserId)
                .relationship(relationship != null ? relationship : "PARENT")
                .isPrimaryContact(true)
                .build();
        guardianRepository.save(sg);
    }

    public List<StudentDTO.Student360Response> getStudentsByCampus(String campusId) {
        return studentRepository.findByCampusId(campusId).stream()
                .map(this::build360Response)
                .collect(Collectors.toList());
    }

    public List<StudentDTO.Student360Response> getStudentsBySection(String sectionId) {
        return studentRepository.findBySectionId(sectionId).stream()
                .map(this::build360Response)
                .collect(Collectors.toList());
    }

    public StudentDTO.Student360Response getStudent360(String studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new IllegalArgumentException("Student not found with id: " + studentId));
        return build360Response(student);
    }

    /**
     * Strict architectural rule #5: Powers embedded Child Learning View inside Parent Portal.
     * Returns all children linked to this guardian parent account.
     */
    public List<StudentDTO.Student360Response> getStudentsForParent(String parentUserId) {
        List<StudentGuardian> links = guardianRepository.findByGuardianUserId(parentUserId);
        return links.stream()
                .map(link -> studentRepository.findById(link.getStudentId()).orElse(null))
                .filter(Objects::nonNull)
                .map(this::build360Response)
                .collect(Collectors.toList());
    }

    private StudentDTO.Student360Response build360Response(Student s) {
        String className = classRepository.findById(s.getClassId()).map(SchoolClass::getName).orElse("Class " + s.getClassId());
        String sectionName = sectionRepository.findById(s.getSectionId()).map(ClassSection::getName).orElse("Section " + s.getSectionId());

        List<StudentDTO.GuardianInfo> guardians = guardianRepository.findByStudentId(s.getId()).stream()
                .map(g -> {
                    User u = userRepository.findById(g.getGuardianUserId()).orElse(null);
                    return StudentDTO.GuardianInfo.builder()
                            .userId(g.getGuardianUserId())
                            .fullName(u != null ? u.getFullName() : "Guardian")
                            .email(u != null ? u.getEmail() : "")
                            .phone(u != null ? u.getPhone() : "")
                            .relationship(g.getRelationship())
                            .isPrimaryContact(g.getIsPrimaryContact())
                            .build();
                })
                .collect(Collectors.toList());

        return StudentDTO.Student360Response.builder()
                .id(s.getId())
                .campusId(s.getCampusId())
                .admissionNumber(s.getAdmissionNumber())
                .rollNumber(s.getRollNumber())
                .fullName(s.getFirstName() + " " + s.getLastName())
                .firstName(s.getFirstName())
                .lastName(s.getLastName())
                .dateOfBirth(s.getDateOfBirth())
                .gender(s.getGender())
                .bloodGroup(s.getBloodGroup())
                .address(s.getAddress())
                .classId(s.getClassId())
                .className(className)
                .sectionId(s.getSectionId())
                .sectionName(sectionName)
                .admissionDate(s.getAdmissionDate())
                .status(s.getStatus())
                .guardians(guardians)
                .attendanceSummary(StudentDTO.AttendanceSummary.builder()
                        .totalDays(120)
                        .presentDays(114)
                        .absentDays(6)
                        .attendancePercentage(95.0)
                        .build())
                .academicSummary(StudentDTO.AcademicPerformanceSummary.builder()
                        .gpa(3.85)
                        .grade("A")
                        .rank(3)
                        .totalSubjects(6)
                        .build())
                .financialSummary(StudentDTO.FinancialSummary.builder()
                        .totalFees(4500.00)
                        .paidFees(3000.00)
                        .outstandingBalance(1500.00)
                        .paymentStatus("PARTIALLY_PAID")
                        .build())
                .build();
    }
}
