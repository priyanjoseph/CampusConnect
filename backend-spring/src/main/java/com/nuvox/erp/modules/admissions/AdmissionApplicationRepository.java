package com.nuvox.erp.modules.admissions;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AdmissionApplicationRepository extends JpaRepository<AdmissionApplication, String> {
    List<AdmissionApplication> findByCampusIdOrderByCreatedAtDesc(String campusId);
    Optional<AdmissionApplication> findByApplicationNumber(String appNumber);
    long countByCampusIdAndStatus(String campusId, String status);
}

