package com.nuvox.erp.modules.teachers;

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
@RequestMapping("/staff")
@RequiredArgsConstructor
@Tag(name = "Staff & Teachers", description = "Faculty, employee profiles, designations and qualifications")
public class StaffController {

    private final StaffService staffService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT')")
    @Operation(summary = "List all staff members in campus")
    public ResponseEntity<ApiResponse<List<StaffDTO.Response>>> listStaff(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId) {
        return ResponseEntity.ok(ApiResponse.success(staffService.getStaffMembers(campusId)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT')")
    @Operation(summary = "Get staff profile by ID")
    public ResponseEntity<ApiResponse<StaffDTO.Response>> getStaff(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.success(staffService.getStaffById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Onboard a new faculty or administrative employee")
    public ResponseEntity<ApiResponse<StaffDTO.Response>> createStaff(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId,
            @Valid @RequestBody StaffDTO.CreateRequest req) {
        StaffDTO.Response resp = staffService.createStaffMember(campusId, req);
        return new ResponseEntity<>(ApiResponse.success("Staff profile created", resp), HttpStatus.CREATED);
    }
}

