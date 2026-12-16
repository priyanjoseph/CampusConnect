package com.nuvox.erp.modules.attendance;

import com.nuvox.erp.common.ApiResponse;
import com.nuvox.erp.modules.auth.CurrentUserService;
import com.nuvox.erp.modules.students.StudentOwnershipService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/attendance")
@RequiredArgsConstructor
@Tag(name = "Attendance", description = "Classroom student registers, staff attendance and percentage analytics")
public class AttendanceController {

    private final AttendanceService attendanceService;
    private final CurrentUserService currentUserService;
    private final StudentOwnershipService studentOwnershipService;

    @PostMapping("/bulk")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER')")
    @Operation(summary = "Record section attendance in batch by teacher")
    public ResponseEntity<ApiResponse<List<StudentAttendance>>> recordAttendance(
            @Valid @RequestBody AttendanceDTO.BulkMarkRequest req) {
        String userId = currentUserService.getCurrentUserId();
        List<StudentAttendance> result = attendanceService.recordBulkAttendance(userId, req);
        return new ResponseEntity<>(ApiResponse.success("Attendance marked successfully", result), HttpStatus.CREATED);
    }

    @GetMapping("/sections/{sectionId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER')")
    @Operation(summary = "Get daily attendance sheet for a specific section and date")
    public ResponseEntity<ApiResponse<List<StudentAttendance>>> getSectionSheet(
            @PathVariable String sectionId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getSectionAttendance(sectionId, date)));
    }

    @GetMapping("/students/{studentId}/history")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get full attendance history for a student (staff or verified student owner)")
    public ResponseEntity<ApiResponse<List<StudentAttendance>>> getStudentHistory(@PathVariable String studentId) {
        String effectiveStudentId = studentOwnershipService.resolveAuthorizedStudentId(
                studentId, StudentOwnershipService.ACADEMIC_STAFF_ROLES);
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getStudentAttendanceHistory(effectiveStudentId)));
    }

    @GetMapping("/students/{studentId}/stats")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get attendance percentage and statistics for a student (staff or verified student owner)")
    public ResponseEntity<ApiResponse<AttendanceDTO.AttendanceStats>> getStudentStats(@PathVariable String studentId) {
        String effectiveStudentId = studentOwnershipService.resolveAuthorizedStudentId(
                studentId, StudentOwnershipService.ACADEMIC_STAFF_ROLES);
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getStudentStats(effectiveStudentId)));
    }
}

