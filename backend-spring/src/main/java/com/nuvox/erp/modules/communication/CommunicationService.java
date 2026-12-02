package com.nuvox.erp.modules.communication;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class CommunicationService {

    private final SchoolAnnouncementRepository announcementRepository;
    private final DirectMessageRepository messageRepository;

    @Transactional(readOnly = true)
    public List<CommunicationDTO.AnnouncementResponse> getAnnouncements(String campusId) {
        String effectiveCampus = campusId != null ? campusId : "c-downtown-01";
        return announcementRepository.findByCampusIdOrderByPublishedDateDesc(effectiveCampus).stream()
                .map(this::mapAnnouncement)
                .collect(Collectors.toList());
    }

    @Transactional
    public CommunicationDTO.AnnouncementResponse createAnnouncement(String campusId, String publisher, CommunicationDTO.AnnouncementRequest request) {
        SchoolAnnouncement entity = SchoolAnnouncement.builder()
                .campusId(campusId != null ? campusId : "c-downtown-01")
                .title(request.getTitle())
                .content(request.getContent())
                .targetRole(request.getTargetRole() != null ? request.getTargetRole() : "ALL")
                .priority(request.getPriority() != null ? request.getPriority() : "NORMAL")
                .publishedBy(publisher)
                .publishedDate(LocalDate.now())
                .build();

        return mapAnnouncement(announcementRepository.save(entity));
    }

    @Transactional(readOnly = true)
    public List<CommunicationDTO.MessageResponse> getUserMessages(String userId) {
        return messageRepository.findBySenderIdOrRecipientIdOrderByCreatedAtDesc(userId, userId).stream()
                .map(this::mapMessage)
                .collect(Collectors.toList());
    }

    @Transactional
    public CommunicationDTO.MessageResponse sendMessage(String campusId, String senderId, String senderName, String senderRole, CommunicationDTO.MessageRequest request) {
        DirectMessage message = DirectMessage.builder()
                .campusId(campusId != null ? campusId : "c-downtown-01")
                .senderId(senderId)
                .senderName(senderName)
                .senderRole(senderRole)
                .recipientId(request.getRecipientId())
                .recipientName(request.getRecipientName() != null ? request.getRecipientName() : "Faculty / Guardian")
                .subject(request.getSubject())
                .body(request.getBody())
                .isRead(false)
                .studentId(request.getStudentId())
                .build();

        return mapMessage(messageRepository.save(message));
    }

    private CommunicationDTO.AnnouncementResponse mapAnnouncement(SchoolAnnouncement a) {
        return CommunicationDTO.AnnouncementResponse.builder()
                .id(a.getId())
                .campusId(a.getCampusId())
                .title(a.getTitle())
                .content(a.getContent())
                .targetRole(a.getTargetRole())
                .priority(a.getPriority())
                .publishedBy(a.getPublishedBy())
                .publishedDate(a.getPublishedDate())
                .build();
    }

    private CommunicationDTO.MessageResponse mapMessage(DirectMessage m) {
        return CommunicationDTO.MessageResponse.builder()
                .id(m.getId())
                .campusId(m.getCampusId())
                .senderId(m.getSenderId())
                .senderName(m.getSenderName())
                .senderRole(m.getSenderRole())
                .recipientId(m.getRecipientId())
                .recipientName(m.getRecipientName())
                .subject(m.getSubject())
                .body(m.getBody())
                .isRead(m.getIsRead())
                .studentId(m.getStudentId())
                .createdAt(m.getCreatedAt())
                .build();
    }
}
