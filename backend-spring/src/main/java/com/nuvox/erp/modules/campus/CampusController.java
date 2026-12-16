package com.nuvox.erp.modules.campus;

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
@RequestMapping("/campuses")
@RequiredArgsConstructor
@Tag(name = "Campuses", description = "Multi-campus isolation and configuration endpoints")
public class CampusController {

    private final CampusService campusService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "List all campuses in organization")
    public ResponseEntity<ApiResponse<List<CampusDTO.Response>>> listCampuses() {
        return ResponseEntity.ok(ApiResponse.success(campusService.getAllCampuses()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Get campus details by ID")
    public ResponseEntity<ApiResponse<CampusDTO.Response>> getCampus(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.success(campusService.getCampusById(id)));
    }

    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Create a new campus branch")
    public ResponseEntity<ApiResponse<CampusDTO.Response>> createCampus(
            @RequestHeader(value = "X-Organization-Id", defaultValue = "org-nuvox-corp") String orgId,
            @Valid @RequestBody CampusDTO.CreateRequest request) {
        CampusDTO.Response response = campusService.createCampus(orgId, request);
        return new ResponseEntity<>(ApiResponse.success("Campus created successfully", response), HttpStatus.CREATED);
    }
}

