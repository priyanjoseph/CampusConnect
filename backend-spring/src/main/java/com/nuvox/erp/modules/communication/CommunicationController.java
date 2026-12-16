package com.nuvox.erp.modules.communication;

import com.nuvox.erp.common.ApiResponse;
import com.nuvox.erp.modules.auth.CurrentUserService;
import com.nuvox.erp.modules.auth.RoleConstants;
import com.nuvox.erp.modules.students.StudentOwnershipService;
import com.nuvox.erp.modules.users.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/core/communication")
@RequiredArgsConstructor
public class CommunicationController {

    private final CommunicationService service;
    private final CurrentUserService currentUserService;
    private final StudentOwnershipService studentOwnershipService;

    @GetMapping("/announcements")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'ACCOUNTANT')")
    public ResponseEntity<ApiResponse<List<CommunicationDTO.AnnouncementResponse>>> getAnnouncements(
            @RequestHeader(value = "X-Campus-Id", required = false) String campusId
    ) {
        List<CommunicationDTO.AnnouncementResponse> list = service.getAnnouncements(campusId);
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @PostMapping("/announcements")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER')")
    public ResponseEntity<ApiResponse<CommunicationDTO.AnnouncementResponse>> createAnnouncement(
            @RequestHeader(value = "X-Campus-Id", required = false) String campusId,
            @RequestBody CommunicationDTO.AnnouncementRequest request
    ) {
        String publisher = currentUserService.getCurrentUserFullName();
        CommunicationDTO.AnnouncementResponse created = service.createAnnouncement(campusId, publisher, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Announcement published", created));
    }

    @GetMapping("/messages")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'ACCOUNTANT')")
    public ResponseEntity<ApiResponse<List<CommunicationDTO.MessageResponse>>> getMessages() {
        String userId = currentUserService.getCurrentUserId();
        List<CommunicationDTO.MessageResponse> list = service.getUserMessages(userId);
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @PostMapping("/messages")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'ACCOUNTANT')")
    public ResponseEntity<ApiResponse<CommunicationDTO.MessageResponse>> sendMessage(
            @RequestHeader(value = "X-Campus-Id", required = false) String campusId,
            @RequestBody CommunicationDTO.MessageRequest request
    ) {
        User currentUser = currentUserService.getCurrentUser();
        String senderRole = RoleConstants.resolvePrimaryActiveRole(currentUser);
        if (StringUtils.hasText(request.getStudentId())) {
            String effectiveStudentId = studentOwnershipService.resolveAuthorizedStudentId(
                    request.getStudentId(), StudentOwnershipService.ALL_STAFF_ROLES);
            request = CommunicationDTO.MessageRequest.builder()
                    .recipientId(request.getRecipientId())
                    .recipientName(request.getRecipientName())
                    .subject(request.getSubject())
                    .body(request.getBody())
                    .studentId(effectiveStudentId)
                    .build();
        }
        CommunicationDTO.MessageResponse sent = service.sendMessage(
                campusId,
                currentUser.getId(),
                currentUser.getFullName(),
                senderRole,
                request
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Message delivered", sent));
    }
}
