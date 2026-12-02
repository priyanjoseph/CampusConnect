package com.nuvox.erp.modules.assignments;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AssignmentRepository extends JpaRepository<Assignment, String> {
    List<Assignment> findBySectionIdOrderByDueDateAsc(String sectionId);
    List<Assignment> findByTeacherUserIdOrderByCreatedAtDesc(String teacherUserId);
}

