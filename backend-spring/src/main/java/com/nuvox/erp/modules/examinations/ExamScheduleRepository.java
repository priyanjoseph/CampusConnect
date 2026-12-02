package com.nuvox.erp.modules.examinations;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ExamScheduleRepository extends JpaRepository<ExamSchedule, String> {
    List<ExamSchedule> findByExaminationIdAndClassId(String examinationId, String classId);
    List<ExamSchedule> findByExaminationId(String examinationId);
}

