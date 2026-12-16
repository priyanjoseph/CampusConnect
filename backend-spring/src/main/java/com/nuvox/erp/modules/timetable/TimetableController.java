package com.nuvox.erp.modules.timetable;

import com.nuvox.erp.common.ApiResponse;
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
@RequestMapping("/timetable")
@RequiredArgsConstructor
@Tag(name = "Timetable Engine", description = "Constraint-based scheduling, conflict checks and master schedules")
public class TimetableController {

    private final TimetableService timetableService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "List timetables for campus")
    public ResponseEntity<ApiResponse<List<Timetable>>> listTimetables(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId) {
        return ResponseEntity.ok(ApiResponse.success(timetableService.getTimetables(campusId)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Create master timetable schedule")
    public ResponseEntity<ApiResponse<Timetable>> createTimetable(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId,
            @Valid @RequestBody TimetableDTO.CreateTimetableRequest req) {
        Timetable tt = timetableService.createTimetable(campusId, req);
        return new ResponseEntity<>(ApiResponse.success("Timetable created", tt), HttpStatus.CREATED);
    }

    @PostMapping("/{timetableId}/slots")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Schedule slot with automated conflict detection (teacher/class/room clashes)")
    public ResponseEntity<ApiResponse<TimetableSlot>> addSlot(
            @PathVariable String timetableId,
            @Valid @RequestBody TimetableDTO.AddSlotRequest req) {
        TimetableSlot slot = timetableService.addSlot(timetableId, req);
        return new ResponseEntity<>(ApiResponse.success("Slot scheduled with zero clashes", slot), HttpStatus.CREATED);
    }

    @GetMapping("/{timetableId}/slots")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get all slots in timetable")
    public ResponseEntity<ApiResponse<List<TimetableSlot>>> getSlots(@PathVariable String timetableId) {
        return ResponseEntity.ok(ApiResponse.success(timetableService.getSlotsByTimetable(timetableId)));
    }

    @GetMapping("/{timetableId}/sections/{sectionId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get class/section timetable grid")
    public ResponseEntity<ApiResponse<List<TimetableSlot>>> getSectionSlots(
            @PathVariable String timetableId,
            @PathVariable String sectionId) {
        return ResponseEntity.ok(ApiResponse.success(timetableService.getSlotsBySection(timetableId, sectionId)));
    }

    @GetMapping("/{timetableId}/teachers/{teacherUserId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER')")
    @Operation(summary = "Get faculty teaching timetable grid")
    public ResponseEntity<ApiResponse<List<TimetableSlot>>> getTeacherSlots(
            @PathVariable String timetableId,
            @PathVariable String teacherUserId) {
        return ResponseEntity.ok(ApiResponse.success(timetableService.getSlotsByTeacher(timetableId, teacherUserId)));
    }

    @PostMapping("/{timetableId}/publish")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Publish timetable making it visible to teachers and parents")
    public ResponseEntity<ApiResponse<Timetable>> publishTimetable(@PathVariable String timetableId) {
        return ResponseEntity.ok(ApiResponse.success("Timetable published", timetableService.publishTimetable(timetableId)));
    }
}

