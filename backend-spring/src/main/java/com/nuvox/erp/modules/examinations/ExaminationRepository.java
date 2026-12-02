package com.nuvox.erp.modules.examinations;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ExaminationRepository extends JpaRepository<Examination, String> {
    List<Examination> findByCampusIdOrderByStartDateDesc(String campusId);
}

