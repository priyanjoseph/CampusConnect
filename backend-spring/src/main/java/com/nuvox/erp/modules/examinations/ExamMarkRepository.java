package com.nuvox.erp.modules.examinations;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ExamMarkRepository extends JpaRepository<ExamMark, String> {
    List<ExamMark> findByExamScheduleId(String examScheduleId);
    Optional<ExamMark> findByExamScheduleIdAndStudentId(String examScheduleId, String studentId);
    List<ExamMark> findByStudentId(String studentId);
}

