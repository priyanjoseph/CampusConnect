package com.nuvox.erp.modules.academics;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SubjectAllocationRepository extends JpaRepository<SubjectAllocation, String> {
    List<SubjectAllocation> findBySectionId(String sectionId);
    List<SubjectAllocation> findByTeacherUserId(String teacherUserId);
}

