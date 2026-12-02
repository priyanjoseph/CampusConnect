package com.nuvox.erp.modules.assignments;

import com.nuvox.erp.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/assignments")
@RequiredArgsConstructor
@Tag(name = "Assignments & LMS", description = "Coursework publishing, student submissions, grading and feedback")
public class AssignmentController {

    private final AssignmentService assignmentService;

    @PostMapping
    @Operation(summary = "Publish homework assignment by faculty")
    public ResponseEntity<ApiResponse<Assignment>> createAssignment(
            @RequestHeader(value = "X-User-Id", defaultValue = "usr-teacher-01") String teacherUserId,
            @Valid @RequestBody AssignmentDTO.CreateAssignmentRequest req) {
        Assignment asgn = assignmentService.createAssignment(teacherUserId, req);
        return new ResponseEntity<>(ApiResponse.success("Assignment published", asgn), HttpStatus.CREATED);
    }

    @GetMapping("/sections/{sectionId}")
    @Operation(summary = "Get assignments for classroom section")
    public ResponseEntity<ApiResponse<List<Assignment>>> getSectionAssignments(@PathVariable String sectionId) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.getAssignmentsBySection(sectionId)));
    }

    @PostMapping("/{assignmentId}/submissions")
    @Operation(summary = "Submit assignment response (accessed via Child Learning View)")
    public ResponseEntity<ApiResponse<AssignmentSubmission>> submitHomework(
            @PathVariable String assignmentId,
            @Valid @RequestBody AssignmentDTO.SubmitHomeworkRequest req) {
        AssignmentSubmission sub = assignmentService.submitAssignment(assignmentId, req);
        return new ResponseEntity<>(ApiResponse.success("Homework submitted successfully", sub), HttpStatus.CREATED);
    }

    @PostMapping("/submissions/{submissionId}/grade")
    @Operation(summary = "Evaluate and grade assignment submission")
    public ResponseEntity<ApiResponse<AssignmentSubmission>> gradeSubmission(
            @PathVariable String submissionId,
            @RequestHeader(value = "X-User-Id", defaultValue = "usr-teacher-01") String teacherUserId,
            @Valid @RequestBody AssignmentDTO.GradeSubmissionRequest req) {
        AssignmentSubmission sub = assignmentService.gradeSubmission(submissionId, teacherUserId, req);
        return ResponseEntity.ok(ApiResponse.success("Submission graded", sub));
    }

    @GetMapping("/{assignmentId}/submissions")
    @Operation(summary = "Get all submissions for an assignment")
    public ResponseEntity<ApiResponse<List<AssignmentSubmission>>> getSubmissions(@PathVariable String assignmentId) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.getSubmissionsForAssignment(assignmentId)));
    }

    @GetMapping("/students/{studentId}/submissions")
    @Operation(summary = "Get all submissions made by a student")
    public ResponseEntity<ApiResponse<List<AssignmentSubmission>>> getStudentSubmissions(@PathVariable String studentId) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.getSubmissionsForStudent(studentId)));
    }
}

