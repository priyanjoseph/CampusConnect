package com.nuvox.erp.modules.admissions;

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
@RequestMapping("/admissions")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
@Tag(name = "Admissions", description = "Student recruitment, enquiries, applications & enrollment lifecycle")
public class AdmissionsController {

    private final AdmissionsService admissionsService;

    @GetMapping("/enquiries")
    @Operation(summary = "List admission enquiries")
    public ResponseEntity<ApiResponse<List<AdmissionEnquiry>>> getEnquiries(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId) {
        return ResponseEntity.ok(ApiResponse.success(admissionsService.getEnquiries(campusId)));
    }

    @PostMapping("/enquiries")
    @Operation(summary = "Submit a prospective student enquiry")
    public ResponseEntity<ApiResponse<AdmissionEnquiry>> createEnquiry(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId,
            @Valid @RequestBody AdmissionsDTO.EnquiryRequest req) {
        AdmissionEnquiry enq = admissionsService.createEnquiry(campusId, req);
        return new ResponseEntity<>(ApiResponse.success("Enquiry recorded", enq), HttpStatus.CREATED);
    }

    @GetMapping("/applications")
    @Operation(summary = "List formal admission applications")
    public ResponseEntity<ApiResponse<List<AdmissionApplication>>> getApplications(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId) {
        return ResponseEntity.ok(ApiResponse.success(admissionsService.getApplications(campusId)));
    }

    @PostMapping("/applications")
    @Operation(summary = "Submit an admission application")
    public ResponseEntity<ApiResponse<AdmissionApplication>> submitApplication(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId,
            @Valid @RequestBody AdmissionsDTO.ApplicationRequest req) {
        AdmissionApplication app = admissionsService.submitApplication(campusId, req);
        return new ResponseEntity<>(ApiResponse.success("Application submitted successfully", app), HttpStatus.CREATED);
    }

    @PatchMapping("/applications/{id}/status")
    @Operation(summary = "Update application status (Review, Document Verification, Approve, Reject, Enroll)")
    public ResponseEntity<ApiResponse<AdmissionApplication>> updateStatus(
            @PathVariable String id,
            @Valid @RequestBody AdmissionsDTO.StatusUpdateRequest req) {
        AdmissionApplication app = admissionsService.updateStatus(id, req);
        return ResponseEntity.ok(ApiResponse.success("Application status updated to " + req.getStatus(), app));
    }

    @GetMapping("/stats")
    @Operation(summary = "Admissions pipeline analytics and funnel KPIs")
    public ResponseEntity<ApiResponse<AdmissionsDTO.AdmissionStatsResponse>> getStats(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId) {
        return ResponseEntity.ok(ApiResponse.success(admissionsService.getStats(campusId)));
    }
}

