package com.nuvox.erp.modules.assignments;

import com.nuvox.erp.common.ApiResponse;
import com.nuvox.erp.modules.auth.CurrentUserService;
import com.nuvox.erp.modules.students.StudentOwnershipService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/assignments")
@RequiredArgsConstructor
@Tag(name = "Assignments & LMS", description = "Coursework publishing, student submissions, grading and feedback")
public class AssignmentController {

    private final AssignmentService assignmentService;
    private final CurrentUserService currentUserService;
    private final StudentOwnershipService studentOwnershipService;

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER')")
    @Operation(summary = "Publish homework assignment by faculty")
    public ResponseEntity<ApiResponse<Assignment>> createAssignment(
            @Valid @RequestBody AssignmentDTO.CreateAssignmentRequest req) {
        String teacherUserId = currentUserService.getCurrentUserId();
        Assignment asgn = assignmentService.createAssignment(teacherUserId, req);
        return new ResponseEntity<>(ApiResponse.success("Assignment published", asgn), HttpStatus.CREATED);
    }

    @GetMapping("/sections/{sectionId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get assignments for classroom section")
    public ResponseEntity<ApiResponse<List<Assignment>>> getSectionAssignments(@PathVariable String sectionId) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.getAssignmentsBySection(sectionId)));
    }

    @PostMapping("/{assignmentId}/submissions")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Submit assignment response (staff or verified student owner)")
    public ResponseEntity<ApiResponse<AssignmentSubmission>> submitHomework(
            @PathVariable String assignmentId,
            @Valid @RequestBody AssignmentDTO.SubmitHomeworkRequest req) {
        String effectiveStudentId = studentOwnershipService.resolveAuthorizedStudentId(
                req.getStudentId(), StudentOwnershipService.ACADEMIC_STAFF_ROLES);
        AssignmentSubmission sub = assignmentService.submitAssignment(assignmentId, effectiveStudentId, req);
        return new ResponseEntity<>(ApiResponse.success("Homework submitted successfully", sub), HttpStatus.CREATED);
    }

    @PostMapping("/submissions/{submissionId}/grade")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER')")
    @Operation(summary = "Evaluate and grade assignment submission")
    public ResponseEntity<ApiResponse<AssignmentSubmission>> gradeSubmission(
            @PathVariable String submissionId,
            @Valid @RequestBody AssignmentDTO.GradeSubmissionRequest req) {
        String teacherUserId = currentUserService.getCurrentUserId();
        AssignmentSubmission sub = assignmentService.gradeSubmission(submissionId, teacherUserId, req);
        return ResponseEntity.ok(ApiResponse.success("Submission graded", sub));
    }

    @GetMapping("/{assignmentId}/submissions")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER')")
    @Operation(summary = "Get all submissions for an assignment")
    public ResponseEntity<ApiResponse<List<AssignmentSubmission>>> getSubmissions(@PathVariable String assignmentId) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.getSubmissionsForAssignment(assignmentId)));
    }

    @GetMapping("/students/{studentId}/submissions")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get all submissions made by a student (staff or verified student owner)")
    public ResponseEntity<ApiResponse<List<AssignmentSubmission>>> getStudentSubmissions(@PathVariable String studentId) {
        String effectiveStudentId = studentOwnershipService.resolveAuthorizedStudentId(
                studentId, StudentOwnershipService.ACADEMIC_STAFF_ROLES);
        return ResponseEntity.ok(ApiResponse.success(assignmentService.getSubmissionsForStudent(effectiveStudentId)));
    }
}

