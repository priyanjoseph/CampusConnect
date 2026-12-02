package com.nuvox.erp;

import com.nuvox.erp.modules.academics.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AcademicsWorkflowTest {

    @Mock
    private AcademicYearRepository academicYearRepository;
    @Mock
    private SchoolClassRepository schoolClassRepository;
    @Mock
    private ClassSectionRepository classSectionRepository;
    @Mock
    private AcademicSubjectRepository academicSubjectRepository;
    @Mock
    private SubjectAllocationRepository subjectAllocationRepository;

    @InjectMocks
    private AcademicsService academicsService;

    private String campusId = "camp-downtown";

    @Test
    void testWorkflow1_AdminCreatesAcademicYearClassesAndSections() {
        // 1. Create Academic Year
        AcademicsDTO.AcademicYearRequest ayReq = AcademicsDTO.AcademicYearRequest.builder()
                .name("Academic Year 2026-2027")
                .code("AY26-27")
                .startDate(LocalDate.of(2026, 8, 1))
                .endDate(LocalDate.of(2027, 5, 30))
                .isCurrent(true)
                .build();

        when(academicYearRepository.save(any(AcademicYear.class))).thenAnswer(i -> i.getArgument(0));

        AcademicYear createdYear = academicsService.createAcademicYear(campusId, ayReq);
        assertNotNull(createdYear.getId());
        assertEquals("Academic Year 2026-2027", createdYear.getName());
        assertEquals("AY26-27", createdYear.getCode());
        assertTrue(createdYear.getIsCurrent());

        // 2. Create Class with Sections (Grade 10 with Section A and Section B)
        AcademicsDTO.ClassRequest classReq = AcademicsDTO.ClassRequest.builder()
                .name("Grade 10")
                .code("GR10")
                .displayOrder(10)
                .sectionNames(List.of("Section A", "Section B"))
                .build();

        when(schoolClassRepository.save(any(SchoolClass.class))).thenAnswer(i -> {
            SchoolClass sc = i.getArgument(0);
            sc.setSections(new ArrayList<>());
            return sc;
        });

        SchoolClass createdClass = academicsService.createClassWithSections(campusId, classReq);
        assertNotNull(createdClass.getId());
        assertEquals("Grade 10", createdClass.getName());
        assertEquals("GR10", createdClass.getCode());
        assertEquals(2, createdClass.getSections().size());

        // 3. Create Academic Subject (Advanced Mathematics)
        AcademicsDTO.SubjectRequest subjReq = AcademicsDTO.SubjectRequest.builder()
                .name("Advanced Mathematics")
                .code("MATH-10")
                .subjectType("THEORY")
                .creditHours(4.0)
                .passMarks(40.0)
                .maxMarks(100.0)
                .build();

        when(academicSubjectRepository.save(any(AcademicSubject.class))).thenAnswer(i -> i.getArgument(0));

        AcademicSubject createdSubject = academicsService.createSubject(campusId, subjReq);
        assertNotNull(createdSubject.getId());
        assertEquals("Advanced Mathematics", createdSubject.getName());
        assertEquals("MATH-10", createdSubject.getCode());
    }

    @Test
    void testWorkflow3And4_AdminAllocatesSubjectAndTeacherQueriesAssignedClasses() {
        AcademicsDTO.AllocationRequest allocReq = AcademicsDTO.AllocationRequest.builder()
                .sectionId("sec-10a")
                .subjectId("subj-math")
                .teacherUserId("usr-teacher-01")
                .periodsPerWeek(5)
                .build();

        when(subjectAllocationRepository.save(any(SubjectAllocation.class))).thenAnswer(i -> i.getArgument(0));

        SubjectAllocation allocation = academicsService.allocateSubjectToTeacher(allocReq);
        assertNotNull(allocation.getId());
        assertEquals("sec-10a", allocation.getSectionId());
        assertEquals("usr-teacher-01", allocation.getTeacherUserId());

        // Teacher queries assigned classes
        when(subjectAllocationRepository.findByTeacherUserId("usr-teacher-01")).thenReturn(List.of(allocation));

        List<SubjectAllocation> teacherAllocations = academicsService.getTeacherAllocations("usr-teacher-01");
        assertEquals(1, teacherAllocations.size());
        assertEquals("subj-math", teacherAllocations.get(0).getSubjectId());
    }
}

