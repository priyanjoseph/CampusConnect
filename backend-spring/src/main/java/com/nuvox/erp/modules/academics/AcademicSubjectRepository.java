package com.nuvox.erp.modules.academics;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AcademicSubjectRepository extends JpaRepository<AcademicSubject, String> {
    List<AcademicSubject> findByCampusId(String campusId);
    Optional<AcademicSubject> findByCampusIdAndCode(String campusId, String code);
}

