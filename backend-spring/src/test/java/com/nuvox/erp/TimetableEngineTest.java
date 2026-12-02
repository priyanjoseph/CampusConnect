package com.nuvox.erp;

import com.nuvox.erp.modules.timetable.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TimetableEngineTest {

    @Mock
    private TimetableRepository timetableRepository;
    @Mock
    private TimetableSlotRepository slotRepository;

    @InjectMocks
    private TimetableService timetableService;

    private Timetable mockTimetable;

    @BeforeEach
    void setUp() {
        mockTimetable = Timetable.builder()
                .id("tt-master-01")
                .campusId("camp-downtown")
                .academicYearId("ay-2026")
                .title("Fall 2026 Master Schedule")
                .isPublished(false)
                .build();
    }

    @Test
    void testConstraint_SlotScheduledWithoutConflict() {
        when(timetableRepository.findById("tt-master-01")).thenReturn(Optional.of(mockTimetable));
        when(slotRepository.findByTimetableIdAndTeacherUserIdAndDayOfWeekAndPeriodNumber(any(), any(), any(), any()))
                .thenReturn(Optional.empty());
        when(slotRepository.findByTimetableIdAndSectionIdAndDayOfWeekAndPeriodNumber(any(), any(), any(), any()))
                .thenReturn(Optional.empty());
        when(slotRepository.findByTimetableIdAndRoomIdAndDayOfWeekAndPeriodNumber(any(), any(), any(), any()))
                .thenReturn(Optional.empty());
        when(slotRepository.save(any(TimetableSlot.class))).thenAnswer(i -> i.getArgument(0));

        TimetableDTO.AddSlotRequest req = TimetableDTO.AddSlotRequest.builder()
                .sectionId("sec-10a")
                .subjectId("subj-math")
                .teacherUserId("usr-teacher-01")
                .roomId("room-101")
                .dayOfWeek("MONDAY")
                .periodNumber(1)
                .startTime(LocalTime.of(8, 30))
                .endTime(LocalTime.of(9, 20))
                .build();

        TimetableSlot slot = timetableService.addSlot("tt-master-01", req);
        assertNotNull(slot.getId());
        assertEquals("sec-10a", slot.getSectionId());
        assertEquals(1, slot.getPeriodNumber());
    }

    @Test
    void testConstraint_TeacherDoubleBookingThrowsException() {
        when(timetableRepository.findById("tt-master-01")).thenReturn(Optional.of(mockTimetable));

        TimetableSlot existingSlot = TimetableSlot.builder()
                .id("slot-existing")
                .timetableId("tt-master-01")
                .sectionId("sec-10b")
                .subjectId("subj-math")
                .teacherUserId("usr-teacher-01")
                .dayOfWeek("MONDAY")
                .periodNumber(1)
                .build();

        // Simulate Teacher Conflict
        when(slotRepository.findByTimetableIdAndTeacherUserIdAndDayOfWeekAndPeriodNumber(
                "tt-master-01", "usr-teacher-01", "MONDAY", 1))
                .thenReturn(Optional.of(existingSlot));

        TimetableDTO.AddSlotRequest clashReq = TimetableDTO.AddSlotRequest.builder()
                .sectionId("sec-10a") // trying to assign same teacher to section 10A at same time
                .subjectId("subj-math")
                .teacherUserId("usr-teacher-01")
                .dayOfWeek("MONDAY")
                .periodNumber(1)
                .startTime(LocalTime.of(8, 30))
                .endTime(LocalTime.of(9, 20))
                .build();

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> timetableService.addSlot("tt-master-01", clashReq));
        assertTrue(ex.getMessage().contains("Teacher Conflict"));
    }

    @Test
    void testConstraint_SectionDoubleBookingThrowsException() {
        when(timetableRepository.findById("tt-master-01")).thenReturn(Optional.of(mockTimetable));
        when(slotRepository.findByTimetableIdAndTeacherUserIdAndDayOfWeekAndPeriodNumber(any(), any(), any(), any()))
                .thenReturn(Optional.empty());

        TimetableSlot existingSlot = TimetableSlot.builder()
                .id("slot-existing")
                .timetableId("tt-master-01")
                .sectionId("sec-10a")
                .subjectId("subj-physics")
                .teacherUserId("usr-teacher-02")
                .dayOfWeek("MONDAY")
                .periodNumber(1)
                .build();

        // Simulate Section Conflict
        when(slotRepository.findByTimetableIdAndSectionIdAndDayOfWeekAndPeriodNumber(
                "tt-master-01", "sec-10a", "MONDAY", 1))
                .thenReturn(Optional.of(existingSlot));

        TimetableDTO.AddSlotRequest clashReq = TimetableDTO.AddSlotRequest.builder()
                .sectionId("sec-10a")
                .subjectId("subj-chem") // Section 10A already has physics at period 1!
                .teacherUserId("usr-teacher-03")
                .dayOfWeek("MONDAY")
                .periodNumber(1)
                .startTime(LocalTime.of(8, 30))
                .endTime(LocalTime.of(9, 20))
                .build();

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> timetableService.addSlot("tt-master-01", clashReq));
        assertTrue(ex.getMessage().contains("Class Conflict"));
    }

    @Test
    void testConstraint_RoomDoubleBookingThrowsException() {
        when(timetableRepository.findById("tt-master-01")).thenReturn(Optional.of(mockTimetable));
        when(slotRepository.findByTimetableIdAndTeacherUserIdAndDayOfWeekAndPeriodNumber(any(), any(), any(), any()))
                .thenReturn(Optional.empty());
        when(slotRepository.findByTimetableIdAndSectionIdAndDayOfWeekAndPeriodNumber(any(), any(), any(), any()))
                .thenReturn(Optional.empty());

        TimetableSlot existingSlot = TimetableSlot.builder()
                .id("slot-existing")
                .timetableId("tt-master-01")
                .sectionId("sec-10b")
                .roomId("lab-chem-01")
                .dayOfWeek("MONDAY")
                .periodNumber(2)
                .build();

        // Simulate Room Conflict
        when(slotRepository.findByTimetableIdAndRoomIdAndDayOfWeekAndPeriodNumber(
                "tt-master-01", "lab-chem-01", "MONDAY", 2))
                .thenReturn(Optional.of(existingSlot));

        TimetableDTO.AddSlotRequest clashReq = TimetableDTO.AddSlotRequest.builder()
                .sectionId("sec-10a")
                .subjectId("subj-biology")
                .teacherUserId("usr-teacher-04")
                .roomId("lab-chem-01") // Lab already booked by 10B!
                .dayOfWeek("MONDAY")
                .periodNumber(2)
                .startTime(LocalTime.of(9, 30))
                .endTime(LocalTime.of(10, 20))
                .build();

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> timetableService.addSlot("tt-master-01", clashReq));
        assertTrue(ex.getMessage().contains("Room Conflict"));
    }
}

