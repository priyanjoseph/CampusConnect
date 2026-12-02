package com.nuvox.erp.modules.communication;

import com.nuvox.erp.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/core/communication")
@RequiredArgsConstructor
public class CommunicationController {

    private final CommunicationService service;

    @GetMapping("/announcements")
    public ResponseEntity<ApiResponse<List<CommunicationDTO.AnnouncementResponse>>> getAnnouncements(
            @RequestHeader(value = "X-Campus-Id", required = false) String campusId
    ) {
        List<CommunicationDTO.AnnouncementResponse> list = service.getAnnouncements(campusId);
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @PostMapping("/announcements")
    public ResponseEntity<ApiResponse<CommunicationDTO.AnnouncementResponse>> createAnnouncement(
            @RequestHeader(value = "X-Campus-Id", required = false) String campusId,
            @RequestBody CommunicationDTO.AnnouncementRequest request
    ) {
        CommunicationDTO.AnnouncementResponse created = service.createAnnouncement(campusId, "Principal Office", request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Announcement published", created));
    }

    @GetMapping("/messages")
    public ResponseEntity<ApiResponse<List<CommunicationDTO.MessageResponse>>> getMessages(
            @RequestParam(value = "user_id", defaultValue = "usr-parent-01") String userId
    ) {
        List<CommunicationDTO.MessageResponse> list = service.getUserMessages(userId);
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @PostMapping("/messages")
    public ResponseEntity<ApiResponse<CommunicationDTO.MessageResponse>> sendMessage(
            @RequestHeader(value = "X-Campus-Id", required = false) String campusId,
            @RequestBody CommunicationDTO.MessageRequest request
    ) {
        CommunicationDTO.MessageResponse sent = service.sendMessage(campusId, "usr-parent-01", "Vikram Sharma", "PARENT", request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Message delivered", sent));
    }
}
