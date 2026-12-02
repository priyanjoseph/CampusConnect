package com.nuvox.erp.modules.attendance;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final StudentAttendanceRepository attendanceRepository;

    @Transactional
    public List<StudentAttendance> recordBulkAttendance(String recorderUserId, AttendanceDTO.BulkMarkRequest req) {
        List<StudentAttendance> savedList = new ArrayList<>();

        for (AttendanceDTO.MarkStudentItem item : req.getRecords()) {
            StudentAttendance record = attendanceRepository.findByStudentIdAndAttendanceDateAndPeriodNumber(
                    item.getStudentId(), req.getAttendanceDate(), req.getPeriodNumber())
                    .orElseGet(() -> StudentAttendance.builder()
                            .id(UUID.randomUUID().toString())
                            .studentId(item.getStudentId())
                            .sectionId(req.getSectionId())
                            .attendanceDate(req.getAttendanceDate())
                            .periodNumber(req.getPeriodNumber())
                            .build());

            record.setStatus(item.getStatus().toUpperCase());
            record.setRemarks(item.getRemarks());
            record.setRecordedByUserId(recorderUserId);

            savedList.add(attendanceRepository.save(record));
        }

        return savedList;
    }

    public List<StudentAttendance> getSectionAttendance(String sectionId, LocalDate date) {
        return attendanceRepository.findBySectionIdAndAttendanceDate(sectionId, date);
    }

    public List<StudentAttendance> getStudentAttendanceHistory(String studentId) {
        return attendanceRepository.findByStudentIdOrderByAttendanceDateDesc(studentId);
    }

    public AttendanceDTO.AttendanceStats getStudentStats(String studentId) {
        long total = attendanceRepository.countByStudentId(studentId);
        long present = attendanceRepository.countByStudentIdAndStatus(studentId, "PRESENT");
        long absent = attendanceRepository.countByStudentIdAndStatus(studentId, "ABSENT");
        long late = attendanceRepository.countByStudentIdAndStatus(studentId, "LATE");

        double percentage = total > 0 ? ((double) present / total) * 100.0 : 100.0;

        return AttendanceDTO.AttendanceStats.builder()
                .studentId(studentId)
                .totalRecordedDays(total)
                .presentDays(present)
                .absentDays(absent)
                .lateDays(late)
                .attendancePercentage(Math.round(percentage * 100.0) / 100.0)
                .build();
    }
}
