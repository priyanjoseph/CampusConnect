package com.nuvox.erp.modules.academics;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AcademicYearRepository extends JpaRepository<AcademicYear, String> {
    List<AcademicYear> findByCampusIdOrderByStartDateDesc(String campusId);
    Optional<AcademicYear> findByCampusIdAndIsCurrentTrue(String campusId);
    Optional<AcademicYear> findByCampusIdAndCode(String campusId, String code);
}

