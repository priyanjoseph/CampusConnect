package com.nuvox.erp.modules.timetable;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TimetableRepository extends JpaRepository<Timetable, String> {
    List<Timetable> findByCampusId(String campusId);
}

