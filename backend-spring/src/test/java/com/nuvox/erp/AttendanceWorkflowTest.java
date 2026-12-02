package com.nuvox.erp;

import com.nuvox.erp.modules.attendance.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AttendanceWorkflowTest {

    @Mock
    private StudentAttendanceRepository attendanceRepository;

    @InjectMocks
    private AttendanceService attendanceService;

    @Test
    void testWorkflow5_TeacherRecordsAttendanceAndCalculatesStats() {
        AttendanceDTO.BulkMarkRequest req = AttendanceDTO.BulkMarkRequest.builder()
                .sectionId("sec-10a")
                .attendanceDate(LocalDate.of(2026, 10, 15))
                .records(List.of(
                        AttendanceDTO.MarkStudentItem.builder().studentId("stu-01").status("PRESENT").build(),
                        AttendanceDTO.MarkStudentItem.builder().studentId("stu-02").status("ABSENT").remarks("Medical leave").build(),
                        AttendanceDTO.MarkStudentItem.builder().studentId("stu-03").status("LATE").remarks("15m late bus").build()
                ))
                .build();

        when(attendanceRepository.findByStudentIdAndAttendanceDateAndPeriodNumber(any(), any(), any()))
                .thenReturn(Optional.empty());
        when(attendanceRepository.save(any(StudentAttendance.class))).thenAnswer(i -> i.getArgument(0));

        List<StudentAttendance> recorded = attendanceService.recordBulkAttendance("usr-teacher-01", req);
        assertEquals(3, recorded.size());
        assertEquals("PRESENT", recorded.get(0).getStatus());
        assertEquals("ABSENT", recorded.get(1).getStatus());
        assertEquals("LATE", recorded.get(2).getStatus());

        // Calculate Stats
        when(attendanceRepository.countByStudentId("stu-01")).thenReturn(20L);
        when(attendanceRepository.countByStudentIdAndStatus("stu-01", "PRESENT")).thenReturn(19L);
        when(attendanceRepository.countByStudentIdAndStatus("stu-01", "ABSENT")).thenReturn(1L);
        when(attendanceRepository.countByStudentIdAndStatus("stu-01", "LATE")).thenReturn(0L);

        AttendanceDTO.AttendanceStats stats = attendanceService.getStudentStats("stu-01");
        assertEquals(20L, stats.getTotalRecordedDays());
        assertEquals(19L, stats.getPresentDays());
        assertEquals(95.0, stats.getAttendancePercentage());
    }
}

