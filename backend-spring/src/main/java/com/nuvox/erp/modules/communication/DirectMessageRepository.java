package com.nuvox.erp.modules.communication;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DirectMessageRepository extends JpaRepository<DirectMessage, String> {
    List<DirectMessage> findByRecipientIdOrderByCreatedAtDesc(String recipientId);
    List<DirectMessage> findBySenderIdOrRecipientIdOrderByCreatedAtDesc(String senderId, String recipientId);
}

