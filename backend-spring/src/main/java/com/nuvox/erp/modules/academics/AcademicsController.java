package com.nuvox.erp.modules.academics;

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
@RequestMapping("/academics")
@RequiredArgsConstructor
@Tag(name = "Academics", description = "Academic structures, classes, sections, subjects & faculty allocations")
public class AcademicsController {

    private final AcademicsService academicsService;

    @GetMapping("/years")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "List academic years for campus")
    public ResponseEntity<ApiResponse<List<AcademicYear>>> getYears(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId) {
        return ResponseEntity.ok(ApiResponse.success(academicsService.getAcademicYears(campusId)));
    }

    @PostMapping("/years")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Create an academic year")
    public ResponseEntity<ApiResponse<AcademicYear>> createYear(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId,
            @Valid @RequestBody AcademicsDTO.AcademicYearRequest req) {
        AcademicYear ay = academicsService.createAcademicYear(campusId, req);
        return new ResponseEntity<>(ApiResponse.success("Academic year created successfully", ay), HttpStatus.CREATED);
    }

    @GetMapping("/classes")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "List classes with embedded sections")
    public ResponseEntity<ApiResponse<List<AcademicsDTO.ClassResponse>>> getClasses(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId) {
        return ResponseEntity.ok(ApiResponse.success(academicsService.getClassesWithSections(campusId)));
    }

    @PostMapping("/classes")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Create a class and auto-generate sections")
    public ResponseEntity<ApiResponse<SchoolClass>> createClass(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId,
            @Valid @RequestBody AcademicsDTO.ClassRequest req) {
        SchoolClass sc = academicsService.createClassWithSections(campusId, req);
        return new ResponseEntity<>(ApiResponse.success("Class and sections created", sc), HttpStatus.CREATED);
    }

    @GetMapping("/subjects")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "List academic subjects")
    public ResponseEntity<ApiResponse<List<AcademicSubject>>> getSubjects(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId) {
        return ResponseEntity.ok(ApiResponse.success(academicsService.getSubjects(campusId)));
    }

    @PostMapping("/subjects")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Define an academic subject")
    public ResponseEntity<ApiResponse<AcademicSubject>> createSubject(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId,
            @Valid @RequestBody AcademicsDTO.SubjectRequest req) {
        AcademicSubject subj = academicsService.createSubject(campusId, req);
        return new ResponseEntity<>(ApiResponse.success("Subject defined", subj), HttpStatus.CREATED);
    }

    @PostMapping("/allocations")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Allocate subject and section to a teacher")
    public ResponseEntity<ApiResponse<SubjectAllocation>> allocateSubject(
            @Valid @RequestBody AcademicsDTO.AllocationRequest req) {
        SubjectAllocation sa = academicsService.allocateSubjectToTeacher(req);
        return new ResponseEntity<>(ApiResponse.success("Teacher allocated to subject", sa), HttpStatus.CREATED);
    }

    @GetMapping("/teacher-allocations/{teacherUserId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER')")
    @Operation(summary = "Get subjects and classes allocated to a specific teacher")
    public ResponseEntity<ApiResponse<List<SubjectAllocation>>> getTeacherAllocations(
            @PathVariable String teacherUserId) {
        return ResponseEntity.ok(ApiResponse.success(academicsService.getTeacherAllocations(teacherUserId)));
    }
}

