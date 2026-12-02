package com.nuvox.erp.modules.admissions;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AdmissionEnquiryRepository extends JpaRepository<AdmissionEnquiry, String> {
    List<AdmissionEnquiry> findByCampusIdOrderByCreatedAtDesc(String campusId);
}

