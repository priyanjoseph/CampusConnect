package com.nuvox.erp.modules.timetable;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TimetableSlotRepository extends JpaRepository<TimetableSlot, String> {
    List<TimetableSlot> findByTimetableId(String timetableId);
    List<TimetableSlot> findByTimetableIdAndSectionId(String timetableId, String sectionId);
    List<TimetableSlot> findByTimetableIdAndTeacherUserId(String timetableId, String teacherUserId);

    // Conflict detection queries
    Optional<TimetableSlot> findByTimetableIdAndTeacherUserIdAndDayOfWeekAndPeriodNumber(
            String timetableId, String teacherUserId, String dayOfWeek, Integer periodNumber);

    Optional<TimetableSlot> findByTimetableIdAndSectionIdAndDayOfWeekAndPeriodNumber(
            String timetableId, String sectionId, String dayOfWeek, Integer periodNumber);

    Optional<TimetableSlot> findByTimetableIdAndRoomIdAndDayOfWeekAndPeriodNumber(
            String timetableId, String roomId, String dayOfWeek, Integer periodNumber);
}

