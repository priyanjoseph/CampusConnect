package com.nuvox.erp.modules.finance;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FeeStructureRepository extends JpaRepository<FeeStructure, String> {
    List<FeeStructure> findByCampusId(String campusId);
    List<FeeStructure> findByCampusIdAndClassId(String campusId, String classId);
}

