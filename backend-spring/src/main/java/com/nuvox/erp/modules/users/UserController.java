package com.nuvox.erp.modules.users;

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
@RequestMapping("/users")
@RequiredArgsConstructor
@Tag(name = "Users", description = "User identity, credentials and profile management")
public class UserController {

    private final UserService userService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "List all active users in organization")
    public ResponseEntity<ApiResponse<List<UserDTO.Response>>> listUsers() {
        return ResponseEntity.ok(ApiResponse.success(userService.getAllUsers()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Get user details by ID")
    public ResponseEntity<ApiResponse<UserDTO.Response>> getUser(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.success(userService.getUserById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
    @Operation(summary = "Provision a new user account")
    public ResponseEntity<ApiResponse<UserDTO.Response>> createUser(
            @RequestHeader(value = "X-Organization-Id", defaultValue = "org-nuvox-corp") String orgId,
            @Valid @RequestBody UserDTO.CreateRequest request) {
        UserDTO.Response response = userService.createUser(orgId, request);
        return new ResponseEntity<>(ApiResponse.success("User provisioned successfully", response), HttpStatus.CREATED);
    }
}

