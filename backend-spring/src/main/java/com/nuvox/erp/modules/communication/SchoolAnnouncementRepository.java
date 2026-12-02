package com.nuvox.erp.modules.communication;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SchoolAnnouncementRepository extends JpaRepository<SchoolAnnouncement, String> {
    List<SchoolAnnouncement> findByCampusIdOrderByPublishedDateDesc(String campusId);
}

