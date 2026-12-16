package com.nuvox.erp.modules.assignments;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AssignmentService {

    private final AssignmentRepository assignmentRepository;
    private final AssignmentSubmissionRepository submissionRepository;

    @Transactional
    public Assignment createAssignment(String teacherUserId, AssignmentDTO.CreateAssignmentRequest req) {
        Assignment asgn = Assignment.builder()
                .id(UUID.randomUUID().toString())
                .sectionId(req.getSectionId())
                .subjectId(req.getSubjectId())
                .teacherUserId(teacherUserId)
                .title(req.getTitle())
                .description(req.getDescription())
                .maxMarks(req.getMaxMarks() != null ? BigDecimal.valueOf(req.getMaxMarks()) : BigDecimal.valueOf(100.0))
                .dueDate(req.getDueDate())
                .attachmentUrl(req.getAttachmentUrl())
                .status("PUBLISHED")
                .build();
        return assignmentRepository.save(asgn);
    }

    public List<Assignment> getAssignmentsBySection(String sectionId) {
        return assignmentRepository.findBySectionIdOrderByDueDateAsc(sectionId);
    }

    public List<Assignment> getAssignmentsByTeacher(String teacherUserId) {
        return assignmentRepository.findByTeacherUserIdOrderByCreatedAtDesc(teacherUserId);
    }

    @Transactional
    public AssignmentSubmission submitAssignment(String assignmentId, AssignmentDTO.SubmitHomeworkRequest req) {
        return submitAssignment(assignmentId, req.getStudentId(), req);
    }

    @Transactional
    public AssignmentSubmission submitAssignment(String assignmentId, String studentId, AssignmentDTO.SubmitHomeworkRequest req) {
        if (studentId == null || studentId.isBlank()) {
            throw new IllegalArgumentException("Student ID is required");
        }

        Assignment asgn = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new IllegalArgumentException("Assignment not found with id: " + assignmentId));

        boolean isLate = LocalDateTime.now().isAfter(asgn.getDueDate());

        AssignmentSubmission sub = submissionRepository.findByAssignmentIdAndStudentId(assignmentId, studentId)
                .orElseGet(() -> AssignmentSubmission.builder()
                        .id(UUID.randomUUID().toString())
                        .assignmentId(assignmentId)
                        .studentId(studentId)
                        .build());

        sub.setSubmissionDate(LocalDateTime.now());
        sub.setSubmissionText(req.getSubmissionText());
        sub.setFileAttachmentUrl(req.getFileAttachmentUrl());
        sub.setStatus(isLate ? "LATE" : "SUBMITTED");

        return submissionRepository.save(sub);
    }

    @Transactional
    public AssignmentSubmission gradeSubmission(String submissionId, String teacherUserId, AssignmentDTO.GradeSubmissionRequest req) {
        AssignmentSubmission sub = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new IllegalArgumentException("Submission not found with id: " + submissionId));

        sub.setObtainedMarks(BigDecimal.valueOf(req.getObtainedMarks()));
        sub.setTeacherFeedback(req.getTeacherFeedback());
        sub.setGradedByUserId(teacherUserId);
        sub.setStatus("GRADED");

        return submissionRepository.save(sub);
    }

    public List<AssignmentSubmission> getSubmissionsForAssignment(String assignmentId) {
        return submissionRepository.findByAssignmentId(assignmentId);
    }

    public List<AssignmentSubmission> getSubmissionsForStudent(String studentId) {
        return submissionRepository.findByStudentIdOrderBySubmissionDateDesc(studentId);
    }
}
