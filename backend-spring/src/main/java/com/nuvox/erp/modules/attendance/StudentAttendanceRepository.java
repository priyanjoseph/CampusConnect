package com.nuvox.erp.modules.attendance;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface StudentAttendanceRepository extends JpaRepository<StudentAttendance, String> {
    List<StudentAttendance> findBySectionIdAndAttendanceDate(String sectionId, LocalDate date);
    List<StudentAttendance> findByStudentIdOrderByAttendanceDateDesc(String studentId);
    Optional<StudentAttendance> findByStudentIdAndAttendanceDateAndPeriodNumber(
            String studentId, LocalDate date, Integer periodNumber);
    long countByStudentIdAndStatus(String studentId, String status);
    long countByStudentId(String studentId);
}

