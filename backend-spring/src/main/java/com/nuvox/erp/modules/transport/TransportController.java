package com.nuvox.erp.modules.transport;

import com.nuvox.erp.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/transport")
@RequiredArgsConstructor
@Tag(name = "Transport & Fleet", description = "Bus routes, vehicle registration and GPS allocations")
public class TransportController {

    private final TransportService transportService;

    @GetMapping("/routes")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "List transport routes")
    public ResponseEntity<ApiResponse<List<TransportRoute>>> listRoutes(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId) {
        return ResponseEntity.ok(ApiResponse.success(transportService.getRoutes(campusId)));
    }

    @PostMapping("/routes")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Define new transport route")
    public ResponseEntity<ApiResponse<TransportRoute>> createRoute(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId,
            @RequestBody TransportRoute route) {
        TransportRoute saved = transportService.createRoute(campusId, route);
        return new ResponseEntity<>(ApiResponse.success("Route created", saved), HttpStatus.CREATED);
    }

    @GetMapping("/vehicles")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "List school buses and transport fleet")
    public ResponseEntity<ApiResponse<List<TransportVehicle>>> listVehicles(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId) {
        return ResponseEntity.ok(ApiResponse.success(transportService.getVehicles(campusId)));
    }

    @PostMapping("/vehicles")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Register transport vehicle")
    public ResponseEntity<ApiResponse<TransportVehicle>> registerVehicle(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId,
            @RequestBody TransportVehicle vehicle) {
        TransportVehicle saved = transportService.registerVehicle(campusId, vehicle);
        return new ResponseEntity<>(ApiResponse.success("Vehicle registered", saved), HttpStatus.CREATED);
    }
}

