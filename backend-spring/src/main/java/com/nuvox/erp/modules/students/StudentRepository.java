package com.nuvox.erp.modules.students;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StudentRepository extends JpaRepository<Student, String> {
    List<Student> findByCampusId(String campusId);
    Page<Student> findByCampusId(String campusId, Pageable pageable);
    List<Student> findBySectionId(String sectionId);
    List<Student> findByUserId(String userId);
    List<Student> findByEmailIgnoreCase(String email);
    Optional<Student> findByAdmissionNumber(String admissionNumber);
    long countByCampusId(String campusId);
}

