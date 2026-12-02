package com.nuvox.erp.modules.timetable;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TimetableService {

    private final TimetableRepository timetableRepository;
    private final TimetableSlotRepository slotRepository;

    @Transactional
    public Timetable createTimetable(String campusId, TimetableDTO.CreateTimetableRequest req) {
        Timetable tt = Timetable.builder()
                .id(UUID.randomUUID().toString())
                .campusId(campusId)
                .academicYearId(req.getAcademicYearId())
                .termId(req.getTermId())
                .title(req.getTitle())
                .isPublished(false)
                .version(1)
                .build();
        return timetableRepository.save(tt);
    }

    public List<Timetable> getTimetables(String campusId) {
        return timetableRepository.findByCampusId(campusId);
    }

    @Transactional
    public TimetableSlot addSlot(String timetableId, TimetableDTO.AddSlotRequest req) {
        Timetable tt = timetableRepository.findById(timetableId)
                .orElseThrow(() -> new IllegalArgumentException("Timetable not found with id: " + timetableId));

        // 1. Teacher Double-Booking Constraint Check
        Optional<TimetableSlot> teacherClash = slotRepository.findByTimetableIdAndTeacherUserIdAndDayOfWeekAndPeriodNumber(
                timetableId, req.getTeacherUserId(), req.getDayOfWeek().toUpperCase(), req.getPeriodNumber());
        if (teacherClash.isPresent()) {
            throw new IllegalArgumentException(String.format(
                    "Teacher Conflict: Teacher %s is already assigned to section %s on %s period %d",
                    req.getTeacherUserId(), teacherClash.get().getSectionId(), req.getDayOfWeek(), req.getPeriodNumber()));
        }

        // 2. Class / Section Double-Booking Constraint Check
        Optional<TimetableSlot> sectionClash = slotRepository.findByTimetableIdAndSectionIdAndDayOfWeekAndPeriodNumber(
                timetableId, req.getSectionId(), req.getDayOfWeek().toUpperCase(), req.getPeriodNumber());
        if (sectionClash.isPresent()) {
            throw new IllegalArgumentException(String.format(
                    "Class Conflict: Section %s already has subject %s scheduled on %s period %d",
                    req.getSectionId(), sectionClash.get().getSubjectId(), req.getDayOfWeek(), req.getPeriodNumber()));
        }

        // 3. Room Double-Booking Constraint Check (if room provided)
        if (req.getRoomId() != null && !req.getRoomId().isBlank()) {
            Optional<TimetableSlot> roomClash = slotRepository.findByTimetableIdAndRoomIdAndDayOfWeekAndPeriodNumber(
                    timetableId, req.getRoomId(), req.getDayOfWeek().toUpperCase(), req.getPeriodNumber());
            if (roomClash.isPresent()) {
                throw new IllegalArgumentException(String.format(
                        "Room Conflict: Room %s is already occupied by section %s on %s period %d",
                        req.getRoomId(), roomClash.get().getSectionId(), req.getDayOfWeek(), req.getPeriodNumber()));
            }
        }

        TimetableSlot slot = TimetableSlot.builder()
                .id(UUID.randomUUID().toString())
                .timetableId(timetableId)
                .sectionId(req.getSectionId())
                .subjectId(req.getSubjectId())
                .teacherUserId(req.getTeacherUserId())
                .roomId(req.getRoomId())
                .dayOfWeek(req.getDayOfWeek().toUpperCase())
                .periodNumber(req.getPeriodNumber())
                .startTime(req.getStartTime())
                .endTime(req.getEndTime())
                .build();

        return slotRepository.save(slot);
    }

    public List<TimetableSlot> getSlotsByTimetable(String timetableId) {
        return slotRepository.findByTimetableId(timetableId);
    }

    public List<TimetableSlot> getSlotsBySection(String timetableId, String sectionId) {
        return slotRepository.findByTimetableIdAndSectionId(timetableId, sectionId);
    }

    public List<TimetableSlot> getSlotsByTeacher(String timetableId, String teacherUserId) {
        return slotRepository.findByTimetableIdAndTeacherUserId(timetableId, teacherUserId);
    }

    @Transactional
    public Timetable publishTimetable(String timetableId) {
        Timetable tt = timetableRepository.findById(timetableId)
                .orElseThrow(() -> new IllegalArgumentException("Timetable not found with id: " + timetableId));
        tt.setIsPublished(true);
        return timetableRepository.save(tt);
    }
}
