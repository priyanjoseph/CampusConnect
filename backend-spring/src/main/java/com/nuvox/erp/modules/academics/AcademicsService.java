package com.nuvox.erp.modules.academics;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AcademicsService {

    private final AcademicYearRepository academicYearRepository;
    private final SchoolClassRepository schoolClassRepository;
    private final ClassSectionRepository classSectionRepository;
    private final AcademicSubjectRepository academicSubjectRepository;
    private final SubjectAllocationRepository subjectAllocationRepository;

    @Transactional
    public AcademicYear createAcademicYear(String campusId, AcademicsDTO.AcademicYearRequest req) {
        if (Boolean.TRUE.equals(req.getIsCurrent())) {
            academicYearRepository.findByCampusIdAndIsCurrentTrue(campusId).ifPresent(curr -> {
                curr.setIsCurrent(false);
                academicYearRepository.save(curr);
            });
        }

        AcademicYear ay = AcademicYear.builder()
                .id(UUID.randomUUID().toString())
                .campusId(campusId)
                .name(req.getName())
                .code(req.getCode().toUpperCase())
                .startDate(req.getStartDate())
                .endDate(req.getEndDate())
                .isCurrent(Boolean.TRUE.equals(req.getIsCurrent()))
                .status("ACTIVE")
                .build();
        return academicYearRepository.save(ay);
    }

    public List<AcademicYear> getAcademicYears(String campusId) {
        return academicYearRepository.findByCampusIdOrderByStartDateDesc(campusId);
    }

    @Transactional
    public SchoolClass createClassWithSections(String campusId, AcademicsDTO.ClassRequest req) {
        SchoolClass sc = SchoolClass.builder()
                .id(UUID.randomUUID().toString())
                .campusId(campusId)
                .name(req.getName())
                .code(req.getCode().toUpperCase())
                .displayOrder(req.getDisplayOrder() != null ? req.getDisplayOrder() : 1)
                .status("ACTIVE")
                .build();

        sc = schoolClassRepository.save(sc);

        List<String> secNames = (req.getSectionNames() != null && !req.getSectionNames().isEmpty())
                ? req.getSectionNames()
                : List.of("Section A");

        for (String secName : secNames) {
            String secCode = secName.replace("Section ", "").trim().toUpperCase();
            ClassSection sec = ClassSection.builder()
                    .id(UUID.randomUUID().toString())
                    .classId(sc.getId())
                    .schoolClass(sc)
                    .name(secName)
                    .code(secCode)
                    .capacity(40)
                    .status("ACTIVE")
                    .build();
            classSectionRepository.save(sec);
            sc.getSections().add(sec);
        }

        return sc;
    }

    public List<AcademicsDTO.ClassResponse> getClassesWithSections(String campusId) {
        return schoolClassRepository.findByCampusIdOrderByDisplayOrderAsc(campusId).stream()
                .map(sc -> {
                    List<AcademicsDTO.SectionResponse> secResps = classSectionRepository.findByClassId(sc.getId()).stream()
                            .map(s -> AcademicsDTO.SectionResponse.builder()
                                    .id(s.getId())
                                    .classId(s.getClassId())
                                    .name(s.getName())
                                    .code(s.getCode())
                                    .capacity(s.getCapacity())
                                    .classTeacherUserId(s.getClassTeacherUserId())
                                    .roomNumber(s.getRoomNumber())
                                    .build())
                            .collect(Collectors.toList());

                    return AcademicsDTO.ClassResponse.builder()
                            .id(sc.getId())
                            .campusId(sc.getCampusId())
                            .name(sc.getName())
                            .code(sc.getCode())
                            .displayOrder(sc.getDisplayOrder())
                            .status(sc.getStatus())
                            .sections(secResps)
                            .build();
                })
                .collect(Collectors.toList());
    }

    @Transactional
    public AcademicSubject createSubject(String campusId, AcademicsDTO.SubjectRequest req) {
        AcademicSubject subj = AcademicSubject.builder()
                .id(UUID.randomUUID().toString())
                .campusId(campusId)
                .name(req.getName())
                .code(req.getCode().toUpperCase())
                .subjectType(req.getSubjectType() != null ? req.getSubjectType() : "THEORY")
                .creditHours(req.getCreditHours() != null ? BigDecimal.valueOf(req.getCreditHours()) : BigDecimal.valueOf(4.0))
                .passMarks(req.getPassMarks() != null ? BigDecimal.valueOf(req.getPassMarks()) : BigDecimal.valueOf(40.0))
                .maxMarks(req.getMaxMarks() != null ? BigDecimal.valueOf(req.getMaxMarks()) : BigDecimal.valueOf(100.0))
                .status("ACTIVE")
                .build();
        return academicSubjectRepository.save(subj);
    }

    public List<AcademicSubject> getSubjects(String campusId) {
        return academicSubjectRepository.findByCampusId(campusId);
    }

    @Transactional
    public SubjectAllocation allocateSubjectToTeacher(AcademicsDTO.AllocationRequest req) {
        SubjectAllocation sa = SubjectAllocation.builder()
                .id(UUID.randomUUID().toString())
                .sectionId(req.getSectionId())
                .subjectId(req.getSubjectId())
                .teacherUserId(req.getTeacherUserId())
                .periodsPerWeek(req.getPeriodsPerWeek() != null ? req.getPeriodsPerWeek() : 5)
                .build();
        return subjectAllocationRepository.save(sa);
    }

    public List<SubjectAllocation> getTeacherAllocations(String teacherUserId) {
        return subjectAllocationRepository.findByTeacherUserId(teacherUserId);
    }
}
