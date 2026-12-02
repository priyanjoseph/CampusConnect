package com.nuvox.erp.modules.students;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StudentGuardianRepository extends JpaRepository<StudentGuardian, StudentGuardian.StudentGuardianId> {
    List<StudentGuardian> findByGuardianUserId(String guardianUserId);
    List<StudentGuardian> findByStudentId(String studentId);
}

