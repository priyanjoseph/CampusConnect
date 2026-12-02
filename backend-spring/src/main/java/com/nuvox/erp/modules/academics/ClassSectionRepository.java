package com.nuvox.erp.modules.academics;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ClassSectionRepository extends JpaRepository<ClassSection, String> {
    List<ClassSection> findByClassId(String classId);
    List<ClassSection> findByClassTeacherUserId(String teacherUserId);
}

