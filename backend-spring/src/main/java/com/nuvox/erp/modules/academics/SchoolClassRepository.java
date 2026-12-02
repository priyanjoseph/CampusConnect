package com.nuvox.erp.modules.academics;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SchoolClassRepository extends JpaRepository<SchoolClass, String> {
    List<SchoolClass> findByCampusIdOrderByDisplayOrderAsc(String campusId);
    Optional<SchoolClass> findByCampusIdAndCode(String campusId, String code);
}

