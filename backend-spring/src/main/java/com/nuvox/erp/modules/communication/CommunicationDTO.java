package com.nuvox.erp.modules.communication;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

public class CommunicationDTO {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AnnouncementRequest {
        private String title;
        private String content;
        private String targetRole;
        private String priority;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AnnouncementResponse {
        private String id;
        private String campusId;
        private String title;
        private String content;
        private String targetRole;
        private String priority;
        private String publishedBy;
        private LocalDate publishedDate;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MessageRequest {
        private String recipientId;
        private String recipientName;
        private String subject;
        private String body;
        private String studentId;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MessageResponse {
        private String id;
        private String campusId;
        private String senderId;
        private String senderName;
        private String senderRole;
        private String recipientId;
        private String recipientName;
        private String subject;
        private String body;
        private Boolean isRead;
        private String studentId;
        private LocalDateTime createdAt;
    }
}

