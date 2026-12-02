package com.nuvox.erp.modules.timetable;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalTime;

@Entity
@Table(name = "timetable_slots")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TimetableSlot {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "timetable_id", length = 36, nullable = false)
    private String timetableId;

    @Column(name = "section_id", length = 36, nullable = false)
    private String sectionId;

    @Column(name = "subject_id", length = 36, nullable = false)
    private String subjectId;

    @Column(name = "teacher_user_id", length = 36, nullable = false)
    private String teacherUserId;

    @Column(name = "room_id", length = 36)
    private String roomId;

    @Column(name = "day_of_week", length = 15, nullable = false)
    private String dayOfWeek; // MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY

    @Column(name = "period_number", nullable = false)
    private Integer periodNumber;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;
}

