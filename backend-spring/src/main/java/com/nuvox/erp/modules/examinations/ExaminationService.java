package com.nuvox.erp.modules.examinations;

import com.nuvox.erp.modules.academics.AcademicSubject;
import com.nuvox.erp.modules.academics.AcademicSubjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ExaminationService {

    private final ExaminationRepository examinationRepository;
    private final ExamScheduleRepository scheduleRepository;
    private final ExamMarkRepository markRepository;
    private final AcademicSubjectRepository subjectRepository;

    @Transactional
    public Examination createExamination(String campusId, ExaminationDTO.CreateExamRequest req) {
        Examination exam = Examination.builder()
                .id(UUID.randomUUID().toString())
                .campusId(campusId)
                .academicYearId(req.getAcademicYearId())
                .name(req.getName())
                .code(req.getCode().toUpperCase())
                .examType(req.getExamType() != null ? req.getExamType() : "TERM_END")
                .startDate(req.getStartDate())
                .endDate(req.getEndDate())
                .isPublished(false)
                .build();
        return examinationRepository.save(exam);
    }

    public List<Examination> getExaminations(String campusId) {
        return examinationRepository.findByCampusIdOrderByStartDateDesc(campusId);
    }

    @Transactional
    public ExamSchedule addSchedule(String examinationId, ExaminationDTO.AddScheduleRequest req) {
        ExamSchedule es = ExamSchedule.builder()
                .id(UUID.randomUUID().toString())
                .examinationId(examinationId)
                .classId(req.getClassId())
                .subjectId(req.getSubjectId())
                .examDate(req.getExamDate())
                .startTime(req.getStartTime())
                .endTime(req.getEndTime())
                .maxMarks(req.getMaxMarks() != null ? BigDecimal.valueOf(req.getMaxMarks()) : BigDecimal.valueOf(100.0))
                .passMarks(req.getPassMarks() != null ? BigDecimal.valueOf(req.getPassMarks()) : BigDecimal.valueOf(40.0))
                .build();
        return scheduleRepository.save(es);
    }

    public List<ExamSchedule> getSchedules(String examinationId, String classId) {
        if (classId != null && !classId.isBlank()) {
            return scheduleRepository.findByExaminationIdAndClassId(examinationId, classId);
        }
        return scheduleRepository.findByExaminationId(examinationId);
    }

    @Transactional
    public List<ExamMark> enterMarks(String scheduleId, String enteredByUserId, ExaminationDTO.BulkMarksEntryRequest req) {
        ExamSchedule schedule = scheduleRepository.findById(scheduleId)
                .orElseThrow(() -> new IllegalArgumentException("Schedule not found with id: " + scheduleId));

        List<ExamMark> savedMarks = new ArrayList<>();
        for (ExaminationDTO.StudentMarkEntry entry : req.getMarks()) {
            BigDecimal marks = BigDecimal.valueOf(entry.getMarksObtained());
            String calculatedGrade = calculateGrade(marks, schedule.getMaxMarks());

            ExamMark mark = markRepository.findByExamScheduleIdAndStudentId(scheduleId, entry.getStudentId())
                    .orElseGet(() -> ExamMark.builder()
                            .id(UUID.randomUUID().toString())
                            .examScheduleId(scheduleId)
                            .studentId(entry.getStudentId())
                            .build());

            mark.setMarksObtained(marks);
            mark.setGrade(calculatedGrade);
            mark.setIsAbsent(Boolean.TRUE.equals(entry.getIsAbsent()));
            mark.setRemarks(entry.getRemarks());
            mark.setEnteredByUserId(enteredByUserId);

            savedMarks.add(markRepository.save(mark));
        }

        return savedMarks;
    }

    @Transactional
    public Examination publishResults(String examinationId) {
        Examination exam = examinationRepository.findById(examinationId)
                .orElseThrow(() -> new IllegalArgumentException("Examination not found with id: " + examinationId));
        exam.setIsPublished(true);
        return examinationRepository.save(exam);
    }

    public List<ExaminationDTO.StudentReportCardItem> getStudentReportCard(String studentId) {
        List<ExamMark> marks = markRepository.findByStudentId(studentId);

        return marks.stream().map(m -> {
            ExamSchedule schedule = scheduleRepository.findById(m.getExamScheduleId()).orElse(null);
            Examination exam = schedule != null ? examinationRepository.findById(schedule.getExaminationId()).orElse(null) : null;
            AcademicSubject subj = schedule != null ? subjectRepository.findById(schedule.getSubjectId()).orElse(null) : null;

            return ExaminationDTO.StudentReportCardItem.builder()
                    .examName(exam != null ? exam.getName() : "Examination")
                    .subjectId(subj != null ? subj.getId() : "")
                    .subjectName(subj != null ? subj.getName() : "Subject")
                    .marksObtained(m.getMarksObtained().doubleValue())
                    .maxMarks(schedule != null ? schedule.getMaxMarks().doubleValue() : 100.0)
                    .grade(m.getGrade())
                    .isAbsent(m.getIsAbsent())
                    .build();
        }).collect(Collectors.toList());
    }

    public String calculateGrade(BigDecimal marks, BigDecimal maxMarks) {
        if (maxMarks.compareTo(BigDecimal.ZERO) == 0) return "F";
        double percentage = (marks.doubleValue() / maxMarks.doubleValue()) * 100.0;
        if (percentage >= 90.0) return "A+";
        if (percentage >= 80.0) return "A";
        if (percentage >= 70.0) return "B";
        if (percentage >= 60.0) return "C";
        if (percentage >= 40.0) return "D";
        return "F";
    }
}
