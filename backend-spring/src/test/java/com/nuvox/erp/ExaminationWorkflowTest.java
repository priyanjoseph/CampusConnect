package com.nuvox.erp;

import com.nuvox.erp.modules.academics.AcademicSubjectRepository;
import com.nuvox.erp.modules.examinations.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ExaminationWorkflowTest {

    @Mock
    private ExaminationRepository examinationRepository;
    @Mock
    private ExamScheduleRepository scheduleRepository;
    @Mock
    private ExamMarkRepository markRepository;
    @Mock
    private AcademicSubjectRepository subjectRepository;

    @InjectMocks
    private ExaminationService examinationService;

    @Test
    void testWorkflow7And8_TeacherEntersMarksAndAdminPublishesResults() {
        // 1. Create Examination Cycle
        ExaminationDTO.CreateExamRequest examReq = ExaminationDTO.CreateExamRequest.builder()
                .academicYearId("ay-2026")
                .name("Term 1 Midterms")
                .code("MID26")
                .examType("MID_TERM")
                .startDate(LocalDate.of(2026, 10, 1))
                .endDate(LocalDate.of(2026, 10, 10))
                .build();

        when(examinationRepository.save(any(Examination.class))).thenAnswer(i -> i.getArgument(0));

        Examination exam = examinationService.createExamination("camp-downtown", examReq);
        assertNotNull(exam.getId());
        assertFalse(exam.getIsPublished());

        // 2. Add Schedule
        ExamSchedule schedule = ExamSchedule.builder()
                .id("sched-01")
                .examinationId(exam.getId())
                .classId("class-gr10")
                .subjectId("subj-chem")
                .examDate(LocalDate.of(2026, 10, 5))
                .startTime(LocalTime.of(9, 0))
                .endTime(LocalTime.of(12, 0))
                .maxMarks(BigDecimal.valueOf(100.0))
                .passMarks(BigDecimal.valueOf(40.0))
                .build();

        when(scheduleRepository.findById("sched-01")).thenReturn(Optional.of(schedule));
        when(markRepository.findByExamScheduleIdAndStudentId(eq("sched-01"), any())).thenReturn(Optional.empty());
        when(markRepository.save(any(ExamMark.class))).thenAnswer(i -> i.getArgument(0));

        // 3. Workflow #7: Teacher Enters Marks
        ExaminationDTO.BulkMarksEntryRequest markReq = ExaminationDTO.BulkMarksEntryRequest.builder()
                .marks(List.of(
                        ExaminationDTO.StudentMarkEntry.builder().studentId("stu-01").marksObtained(94.0).build(),
                        ExaminationDTO.StudentMarkEntry.builder().studentId("stu-02").marksObtained(78.0).build(),
                        ExaminationDTO.StudentMarkEntry.builder().studentId("stu-03").marksObtained(35.0).build()
                ))
                .build();

        List<ExamMark> marks = examinationService.enterMarks("sched-01", "usr-teacher-01", markReq);
        assertEquals(3, marks.size());
        assertEquals("A+", marks.get(0).getGrade()); // 94% -> A+
        assertEquals("B", marks.get(1).getGrade());  // 78% -> B
        assertEquals("F", marks.get(2).getGrade());  // 35% -> F

        // 4. Workflow #8: Authorized User Publishes Results
        when(examinationRepository.findById(exam.getId())).thenReturn(Optional.of(exam));

        Examination published = examinationService.publishResults(exam.getId());
        assertTrue(published.getIsPublished());
    }
}

