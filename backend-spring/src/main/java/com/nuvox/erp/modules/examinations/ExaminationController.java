package com.nuvox.erp.modules.examinations;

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
@RequestMapping("/examinations")
@RequiredArgsConstructor
@Tag(name = "Examinations", description = "Assessment cycles, hall tickets, marks grading & report card publishing")
public class ExaminationController {

    private final ExaminationService examinationService;
    private final CurrentUserService currentUserService;
    private final StudentOwnershipService studentOwnershipService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "List all examination sessions")
    public ResponseEntity<ApiResponse<List<Examination>>> listExaminations(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId) {
        return ResponseEntity.ok(ApiResponse.success(examinationService.getExaminations(campusId)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Create an examination assessment cycle")
    public ResponseEntity<ApiResponse<Examination>> createExamination(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId,
            @Valid @RequestBody ExaminationDTO.CreateExamRequest req) {
        Examination exam = examinationService.createExamination(campusId, req);
        return new ResponseEntity<>(ApiResponse.success("Exam cycle created", exam), HttpStatus.CREATED);
    }

    @PostMapping("/{examinationId}/schedules")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Add exam timetable schedule slot")
    public ResponseEntity<ApiResponse<ExamSchedule>> addSchedule(
            @PathVariable String examinationId,
            @Valid @RequestBody ExaminationDTO.AddScheduleRequest req) {
        ExamSchedule schedule = examinationService.addSchedule(examinationId, req);
        return new ResponseEntity<>(ApiResponse.success("Exam slot scheduled", schedule), HttpStatus.CREATED);
    }

    @GetMapping("/{examinationId}/schedules")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get exam schedules for examination cycle")
    public ResponseEntity<ApiResponse<List<ExamSchedule>>> getSchedules(
            @PathVariable String examinationId,
            @RequestParam(required = false) String classId) {
        return ResponseEntity.ok(ApiResponse.success(examinationService.getSchedules(examinationId, classId)));
    }

    @PostMapping("/schedules/{scheduleId}/marks")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER')")
    @Operation(summary = "Batch enter marks for students with automated grading")
    public ResponseEntity<ApiResponse<List<ExamMark>>> enterMarks(
            @PathVariable String scheduleId,
            @Valid @RequestBody ExaminationDTO.BulkMarksEntryRequest req) {
        String enteredByUserId = currentUserService.getCurrentUserId();
        List<ExamMark> marks = examinationService.enterMarks(scheduleId, enteredByUserId, req);
        return ResponseEntity.ok(ApiResponse.success("Marks recorded and grades calculated", marks));
    }

    @PostMapping("/{examinationId}/publish")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Publish results making them available on student report cards")
    public ResponseEntity<ApiResponse<Examination>> publishResults(@PathVariable String examinationId) {
        Examination exam = examinationService.publishResults(examinationId);
        return ResponseEntity.ok(ApiResponse.success("Results officially published", exam));
    }

    @GetMapping("/students/{studentId}/report-card")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get student report card (staff or verified student owner)")
    public ResponseEntity<ApiResponse<List<ExaminationDTO.StudentReportCardItem>>> getReportCard(
            @PathVariable String studentId) {
        String effectiveStudentId = studentOwnershipService.resolveAuthorizedStudentId(
                studentId, StudentOwnershipService.ACADEMIC_STAFF_ROLES);
        return ResponseEntity.ok(ApiResponse.success(examinationService.getStudentReportCard(effectiveStudentId)));
    }
}

