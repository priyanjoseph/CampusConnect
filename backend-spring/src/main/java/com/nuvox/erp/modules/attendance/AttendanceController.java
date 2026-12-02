package com.nuvox.erp.modules.attendance;

import com.nuvox.erp.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/attendance")
@RequiredArgsConstructor
@Tag(name = "Attendance", description = "Classroom student registers, staff attendance and percentage analytics")
public class AttendanceController {

    private final AttendanceService attendanceService;

    @PostMapping("/bulk")
    @Operation(summary = "Record section attendance in batch by teacher")
    public ResponseEntity<ApiResponse<List<StudentAttendance>>> recordAttendance(
            @RequestHeader(value = "X-User-Id", defaultValue = "usr-teacher-01") String userId,
            @Valid @RequestBody AttendanceDTO.BulkMarkRequest req) {
        List<StudentAttendance> result = attendanceService.recordBulkAttendance(userId, req);
        return new ResponseEntity<>(ApiResponse.success("Attendance marked successfully", result), HttpStatus.CREATED);
    }

    @GetMapping("/sections/{sectionId}")
    @Operation(summary = "Get daily attendance sheet for a specific section and date")
    public ResponseEntity<ApiResponse<List<StudentAttendance>>> getSectionSheet(
            @PathVariable String sectionId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getSectionAttendance(sectionId, date)));
    }

    @GetMapping("/students/{studentId}/history")
    @Operation(summary = "Get full attendance history for a student")
    public ResponseEntity<ApiResponse<List<StudentAttendance>>> getStudentHistory(@PathVariable String studentId) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getStudentAttendanceHistory(studentId)));
    }

    @GetMapping("/students/{studentId}/stats")
    @Operation(summary = "Get attendance percentage and statistics for a student")
    public ResponseEntity<ApiResponse<AttendanceDTO.AttendanceStats>> getStudentStats(@PathVariable String studentId) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getStudentStats(studentId)));
    }
}

