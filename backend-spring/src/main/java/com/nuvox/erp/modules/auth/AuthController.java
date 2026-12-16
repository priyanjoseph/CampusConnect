package com.nuvox.erp.modules.auth;

import com.nuvox.erp.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Authentication, JWT tokens and session lifecycle")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    @Operation(summary = "User login with email and password")
    public ResponseEntity<ApiResponse<AuthDTO.TokenResponse>> login(@Valid @RequestBody AuthDTO.LoginRequest request) {
        AuthDTO.TokenResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.success("Authentication successful", response));
    }

    @PostMapping("/logout")
    @Operation(summary = "Logout active session")
    public ResponseEntity<ApiResponse<Map<String, String>>> logout() {
        return ResponseEntity.ok(ApiResponse.success("Successfully logged out", Map.of("status", "logged_out")));
    }

    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'ACCOUNTANT')")
    @Operation(summary = "Get current authenticated principal")
    public ResponseEntity<ApiResponse<Map<String, Object>>> me(org.springframework.security.core.Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).body(ApiResponse.error("Authentication required"));
        }
        return ResponseEntity.ok(ApiResponse.success("Authenticated principal", Map.of(
            "userId", authentication.getPrincipal(),
            "authorities", authentication.getAuthorities().stream().map(Object::toString).toList()
        )));
    }
}

