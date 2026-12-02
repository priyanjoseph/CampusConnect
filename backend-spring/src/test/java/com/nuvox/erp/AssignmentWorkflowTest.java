package com.nuvox.erp;

import com.nuvox.erp.modules.assignments.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AssignmentWorkflowTest {

    @Mock
    private AssignmentRepository assignmentRepository;
    @Mock
    private AssignmentSubmissionRepository submissionRepository;

    @InjectMocks
    private AssignmentService assignmentService;

    @Test
    void testWorkflow6_TeacherCreatesAssignmentStudentSubmitsAndTeacherGrades() {
        // 1. Teacher creates assignment
        AssignmentDTO.CreateAssignmentRequest createReq = AssignmentDTO.CreateAssignmentRequest.builder()
                .sectionId("sec-10a")
                .subjectId("subj-physics")
                .title("Newtonian Mechanics Problem Set")
                .description("Complete problems 1 through 10 in chapter 4.")
                .maxMarks(100.0)
                .dueDate(LocalDateTime.now().plusDays(5))
                .build();

        when(assignmentRepository.save(any(Assignment.class))).thenAnswer(i -> i.getArgument(0));

        Assignment assignment = assignmentService.createAssignment("usr-teacher-01", createReq);
        assertNotNull(assignment.getId());
        assertEquals("Newtonian Mechanics Problem Set", assignment.getTitle());
        assertEquals("PUBLISHED", assignment.getStatus());

        // 2. Student submits assignment
        when(assignmentRepository.findById(assignment.getId())).thenReturn(Optional.of(assignment));
        when(submissionRepository.findByAssignmentIdAndStudentId(assignment.getId(), "stu-01"))
                .thenReturn(Optional.empty());
        when(submissionRepository.save(any(AssignmentSubmission.class))).thenAnswer(i -> i.getArgument(0));

        AssignmentDTO.SubmitHomeworkRequest subReq = AssignmentDTO.SubmitHomeworkRequest.builder()
                .studentId("stu-01")
                .submissionText("Solutions attached with calculus derivations.")
                .fileAttachmentUrl("https://nuvox.s3.amazonaws.com/submissions/physics_hw1.pdf")
                .build();

        AssignmentSubmission submission = assignmentService.submitAssignment(assignment.getId(), subReq);
        assertNotNull(submission.getId());
        assertEquals("SUBMITTED", submission.getStatus());

        // 3. Teacher evaluates and grades submission
        when(submissionRepository.findById(submission.getId())).thenReturn(Optional.of(submission));

        AssignmentDTO.GradeSubmissionRequest gradeReq = AssignmentDTO.GradeSubmissionRequest.builder()
                .obtainedMarks(96.0)
                .teacherFeedback("Excellent work on question 7!")
                .build();

        AssignmentSubmission graded = assignmentService.gradeSubmission(submission.getId(), "usr-teacher-01", gradeReq);
        assertEquals("GRADED", graded.getStatus());
        assertEquals(BigDecimal.valueOf(96.0), graded.getObtainedMarks());
        assertEquals("Excellent work on question 7!", graded.getTeacherFeedback());
    }
}

