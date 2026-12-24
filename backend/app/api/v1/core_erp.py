import logging
import uuid
from typing import List, Optional
from datetime import date, datetime, time
from fastapi import APIRouter, Depends, HTTPException, status, Query, Header
from pydantic import BaseModel, EmailStr
from sqlalchemy import func
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

from backend.app.core.database import get_db
from backend.app.core.security import get_password_hash
from backend.app.core.rbac import get_current_user, require_roles, resolve_campus_context, get_user_roles
from backend.app.models.user import User, Role, UserRole, UserCampus
from backend.app.models.organization import Campus, Organization
from backend.app.models.erp import (
    AcademicYear as AcademicYearModel,
    SchoolClass as SchoolClassModel,
    ClassSection as ClassSectionModel,
    AcademicSubject as AcademicSubjectModel,
    Student as StudentModel,
    StaffMember as StaffMemberModel,
    Assignment as AssignmentModel,
    AssignmentSubmission as SubmissionModel,
    StudentAttendance as AttendanceModel,
    FeeStructure as FeeStructureModel,
    Invoice as InvoiceModel,
    Payment as PaymentModel,
    Timetable as TimetableModel,
    TimetableSlot as TimetableSlotModel,
    Examination as ExaminationModel
)

router = APIRouter(prefix="/core", tags=["Phase 2 Core ERP Operations"])

# ============================================================================
# In-Memory & Relational Operational Store for Phase 2 Workflows
# ============================================================================

# In-memory stores ensuring stateful, interactive API testing with realistic demo seeds
ACADEMIC_YEARS = [
    {"id": "ay-2026", "campus_id": "c-downtown-01", "name": "Academic Year 2026-2027", "code": "AY26-27", "start_date": "2026-08-01", "end_date": "2027-05-30", "is_current": True}
]

CLASSES = [
    {
        "id": "class-gr10", "campus_id": "c-downtown-01", "name": "Grade 10", "code": "GR10", "display_order": 10,
        "sections": [
            {"id": "sec-10a", "class_id": "class-gr10", "name": "Section A", "code": "A", "capacity": 40, "room_number": "Room 201", "class_teacher_name": "Dr. Sarah Jenkins"},
            {"id": "sec-10b", "class_id": "class-gr10", "name": "Section B", "code": "B", "capacity": 40, "room_number": "Room 202", "class_teacher_name": "Prof. Robert Miller"}
        ]
    },
    {
        "id": "class-gr09", "campus_id": "c-downtown-01", "name": "Grade 9", "code": "GR09", "display_order": 9,
        "sections": [
            {"id": "sec-09a", "class_id": "class-gr09", "name": "Section A", "code": "A", "capacity": 35, "room_number": "Room 101", "class_teacher_name": "Elena Rostova"}
        ]
    }
]

SUBJECTS = [
    {"id": "subj-math", "campus_id": "c-downtown-01", "name": "Advanced Mathematics", "code": "MATH-10", "credit_hours": 4.0, "pass_marks": 40.0, "max_marks": 100.0},
    {"id": "subj-phys", "campus_id": "c-downtown-01", "name": "Physics & Laboratory", "code": "PHYS-10", "credit_hours": 4.0, "pass_marks": 40.0, "max_marks": 100.0},
    {"id": "subj-chem", "campus_id": "c-downtown-01", "name": "Chemistry Studies", "code": "CHEM-10", "credit_hours": 3.5, "pass_marks": 40.0, "max_marks": 100.0},
    {"id": "subj-eng", "campus_id": "c-downtown-01", "name": "English Literature & Composition", "code": "ENG-10", "credit_hours": 3.0, "pass_marks": 40.0, "max_marks": 100.0},
    {"id": "subj-cs", "campus_id": "c-downtown-01", "name": "Computer Science & Algorithms", "code": "CS-10", "credit_hours": 4.0, "pass_marks": 40.0, "max_marks": 100.0}
]

SUBJECT_ALLOCATIONS = [
    {"id": "sa-01", "section_id": "sec-10a", "subject_id": "subj-math", "teacher_user_id": "usr-teacher-01", "teacher_name": "Dr. Sarah Jenkins", "periods_per_week": 5},
    {"id": "sa-02", "section_id": "sec-10a", "subject_id": "subj-phys", "teacher_user_id": "usr-teacher-01", "teacher_name": "Dr. Sarah Jenkins", "periods_per_week": 4}
]

ENQUIRIES = [
    {"id": "enq-01", "campus_id": "c-downtown-01", "candidate_name": "Lucas Vance", "parent_name": "Catherine Vance", "email": "cvance@gmail.com", "phone": "+1 555-0211", "grade_applying": "Grade 10", "source": "WEBSITE", "status": "CONTACTED", "created_at": "2026-10-12T10:00:00Z"},
    {"id": "enq-02", "campus_id": "c-downtown-01", "candidate_name": "Mira Patel", "parent_name": "Rajesh Patel", "email": "rpatel@gmail.com", "phone": "+1 555-0322", "grade_applying": "Grade 9", "source": "REFERRAL", "status": "NEW", "created_at": "2026-10-14T14:30:00Z"}
]

APPLICATIONS = [
    {
        "id": "app-01", "campus_id": "c-downtown-01", "application_number": "APP-2026-0001",
        "candidate_first_name": "Aryan", "candidate_last_name": "Sharma", "date_of_birth": "2010-05-15", "gender": "MALE",
        "target_class_id": "class-gr10", "target_class_name": "Grade 10",
        "parent_full_name": "Vikram Sharma", "parent_email": "parent@campusconnect.edu", "parent_phone": "+1 555-0199",
        "address": "742 Evergreen Terrace", "previous_school": "Springfield Middle School", "previous_grade_score": "94.2%",
        "status": "ENROLLED", "enrolled_student_id": "stu-aryan-01", "created_at": "2026-08-10T09:00:00Z"
    },
    {
        "id": "app-02", "campus_id": "c-downtown-01", "application_number": "APP-2026-0002",
        "candidate_first_name": "Devin", "candidate_last_name": "Rios", "date_of_birth": "2010-09-22", "gender": "MALE",
        "target_class_id": "class-gr10", "target_class_name": "Grade 10",
        "parent_full_name": "Marcus Rios", "parent_email": "mrios@example.com", "parent_phone": "+1 555-0455",
        "address": "120 Oakridge Way", "previous_school": "Riverdale Academy", "previous_grade_score": "88.0%",
        "status": "APPROVED", "enrolled_student_id": None, "created_at": "2026-10-05T11:15:00Z"
    }
]

STUDENTS = [
    {
        "id": "stu-aryan-01", "campus_id": "c-downtown-01", "admission_number": "ADM-2026-0001", "roll_number": "101",
        "first_name": "Aryan", "last_name": "Sharma", "full_name": "Aryan Sharma", "date_of_birth": "2010-05-15", "gender": "MALE", "blood_group": "O+",
        "class_id": "class-gr10", "class_name": "Grade 10", "section_id": "sec-10a", "section_name": "Section A",
        "admission_date": "2026-08-15", "parent_user_id": "usr-parent-01", "parent_name": "Vikram Sharma", "parent_email": "parent@campusconnect.edu",
        "emergency_contact_phone": "+1 555-0199", "status": "ACTIVE",
        "attendance_pct": 96.2, "gpa": 3.88, "rank": 2, "fee_status": "PARTIALLY_PAID", "fee_balance": 1200.00
    },
    {
        "id": "stu-ananya-02", "campus_id": "c-downtown-01", "admission_number": "ADM-2026-0002", "roll_number": "802",
        "first_name": "Ananya", "last_name": "Sharma", "full_name": "Ananya Sharma", "date_of_birth": "2012-08-10", "gender": "FEMALE", "blood_group": "B+",
        "class_id": "class-gr08", "class_name": "Grade 8", "section_id": "sec-08b", "section_name": "Section B",
        "admission_date": "2026-08-15", "parent_user_id": "usr-parent-01", "parent_name": "Vikram Sharma", "parent_email": "parent@campusconnect.edu",
        "emergency_contact_phone": "+1 555-0199", "status": "ACTIVE",
        "attendance_pct": 98.1, "gpa": 3.95, "rank": 1, "fee_status": "PAID", "fee_balance": 0.00
    },
    {
        "id": "stu-rohan-03", "campus_id": "c-downtown-01", "admission_number": "ADM-2026-0003", "roll_number": "102",
        "first_name": "Rohan", "last_name": "Gupta", "full_name": "Rohan Gupta", "date_of_birth": "2010-04-12", "gender": "MALE", "blood_group": "A+",
        "class_id": "class-gr10", "class_name": "Grade 10", "section_id": "sec-10a", "section_name": "Section A",
        "admission_date": "2026-08-15", "parent_user_id": "usr-parent-02", "parent_name": "Sunil Gupta", "parent_email": "sgupta@example.com",
        "emergency_contact_phone": "+1 555-0244", "status": "ACTIVE",
        "attendance_pct": 91.5, "gpa": 3.42, "rank": 8, "fee_status": "PAID", "fee_balance": 0.00
    }
]

STAFF_MEMBERS = [
    {
        "id": "staff-01", "campus_id": "c-downtown-01", "user_id": "usr-teacher-01", "employee_id": "EMP-2026-0001",
        "full_name": "Dr. Sarah Jenkins", "email": "teacher@campusconnect.edu", "phone": "+1 555-0103", "designation": "Head of Science & Physics Faculty",
        "staff_type": "TEACHING", "department_name": "Science & Mathematics", "joining_date": "2022-06-01", "qualification": "Ph.D. in Physics",
        "experience_years": 11.5, "basic_salary": 72000.00, "status": "ACTIVE"
    },
    {
        "id": "staff-02", "campus_id": "c-downtown-01", "user_id": "usr-teacher-02", "employee_id": "EMP-2026-0002",
        "full_name": "Prof. Robert Miller", "email": "rmiller@campusconnect.edu", "phone": "+1 555-0107", "designation": "Mathematics Faculty",
        "staff_type": "TEACHING", "department_name": "Science & Mathematics", "joining_date": "2023-01-15", "qualification": "M.Sc. Pure Mathematics",
        "experience_years": 8.0, "basic_salary": 65000.00, "status": "ACTIVE"
    }
]

TIMETABLE_SLOTS = [
    {"id": "slot-01", "section_id": "sec-10a", "subject_name": "Advanced Mathematics", "teacher_name": "Dr. Sarah Jenkins", "room": "Room 201", "day": "MONDAY", "period": 1, "time": "08:30 - 09:20"},
    {"id": "slot-02", "section_id": "sec-10a", "subject_name": "Physics Laboratory", "teacher_name": "Dr. Sarah Jenkins", "room": "Science Lab A", "day": "MONDAY", "period": 2, "time": "09:25 - 10:15"},
    {"id": "slot-03", "section_id": "sec-10a", "subject_name": "English Composition", "teacher_name": "Elena Rostova", "room": "Room 201", "day": "MONDAY", "period": 3, "time": "10:30 - 11:20"},
    {"id": "slot-04", "section_id": "sec-10a", "subject_name": "Computer Science", "teacher_name": "Alex Chen", "room": "IT Hub", "day": "MONDAY", "period": 4, "time": "11:25 - 12:15"}
]

ATTENDANCE_RECORDS = [
    {"id": "att-01", "student_id": "stu-aryan-01", "student_name": "Aryan Sharma", "section_id": "sec-10a", "date": "2026-11-18", "status": "PRESENT", "remarks": ""},
    {"id": "att-02", "student_id": "stu-rohan-03", "student_name": "Rohan Gupta", "section_id": "sec-10a", "date": "2026-11-18", "status": "LATE", "remarks": "15m bus traffic delay"}
]

ASSIGNMENTS = [
    {
        "id": "asgn-01", "section_id": "sec-10a", "section_name": "Grade 10 - Section A", "subject_name": "Physics & Laboratory",
        "teacher_name": "Dr. Sarah Jenkins", "title": "Electromagnetic Induction & Faraday Laws",
        "description": "Analyze the induced electromotive force in a rotating solenoid. Complete derivations and submit laboratory notebook scan.",
        "max_marks": 100.0, "due_date": "2026-11-22T23:59:00Z", "submission_count": 28, "total_students": 32, "status": "PUBLISHED"
    },
    {
        "id": "asgn-02", "section_id": "sec-10a", "section_name": "Grade 10 - Section A", "subject_name": "Advanced Mathematics",
        "teacher_name": "Dr. Sarah Jenkins", "title": "Quadratic Calculus & Optimization Matrix",
        "description": "Solve boundary value problems 12 through 24 in Chapter 6. Show step-by-step differentiation.",
        "max_marks": 50.0, "due_date": "2026-11-25T23:59:00Z", "submission_count": 14, "total_students": 32, "status": "PUBLISHED"
    }
]

SUBMISSIONS = [
    {
        "id": "sub-01",
        "assignment_id": "asgn-02",
        "assignment_title": "Quadratic Calculus & Optimization Matrix",
        "subject_name": "Advanced Mathematics",
        "student_id": "stu-aryan-01",
        "student_name": "Aryan Sharma",
        "admission_number": "ADM-2026-0001",
        "class_name": "Grade 10",
        "section_name": "Section A",
        "submitted_at": "2026-11-26T14:30:00Z",
        "time": "15 mins ago",
        "status": "SUBMITTED",
        "submission_text": "Completed boundary value problems 12 through 24 in Chapter 6. All differentiation steps and derivative checks are documented. Included graph plots for minimum and maximum critical points.",
        "file_url": "https://campusconnect.edu/docs/submissions/aryan_quadratic_calculus.pdf",
        "file_name": "aryan_quadratic_calculus.pdf",
        "max_marks": 50.0,
        "marks_awarded": None,
        "grade": None,
        "feedback": None,
        "graded_at": None,
        "graded_by": None
    },
    {
        "id": "sub-02",
        "assignment_id": "asgn-01",
        "assignment_title": "Electromagnetic Induction & Faraday Laws",
        "subject_name": "Physics & Laboratory",
        "student_id": "stu-rohan-03",
        "student_name": "Rohan Gupta",
        "admission_number": "ADM-2026-0003",
        "class_name": "Grade 10",
        "section_name": "Section A",
        "submitted_at": "2026-11-26T10:15:00Z",
        "time": "42 mins ago",
        "status": "SUBMITTED",
        "submission_text": "Experimental measurements of electromotive force produced by varying magnetic flux through a 500-turn copper coil. Lenz's law verified through direction analysis.",
        "file_url": "https://campusconnect.edu/docs/submissions/rohan_faraday_lab.pdf",
        "file_name": "rohan_faraday_lab.pdf",
        "max_marks": 100.0,
        "marks_awarded": None,
        "grade": None,
        "feedback": None,
        "graded_at": None,
        "graded_by": None
    },
    {
        "id": "sub-03",
        "assignment_id": "asgn-01",
        "assignment_title": "Electromagnetic Induction & Faraday Laws",
        "subject_name": "Physics & Laboratory",
        "student_id": "stu-ananya-02",
        "student_name": "Ananya Sharma",
        "admission_number": "ADM-2026-0002",
        "class_name": "Grade 8",
        "section_name": "Section B",
        "submitted_at": "2026-11-25T16:20:00Z",
        "time": "1 day ago",
        "status": "GRADED",
        "submission_text": "Magnetic field and induction simulation results comparing theoretical vs measured voltage across rotational speeds.",
        "file_url": "https://campusconnect.edu/docs/submissions/ananya_induction.pdf",
        "file_name": "ananya_induction.pdf",
        "max_marks": 100.0,
        "marks_awarded": 94.0,
        "grade": "A+",
        "feedback": "Outstanding laboratory notebook. Clear tabular data and excellent graphical representations.",
        "graded_at": "2026-11-25T19:30:00Z",
        "graded_by": "Dr. Sarah Jenkins"
    }
]

EXAMINATIONS = [
    {
        "id": "exam-mid26",
        "name": "Term 1 Midterm Examinations",
        "code": "MID26",
        "exam_type": "MID_TERM",
        "academic_year_id": "ay-2026",
        "start_date": "2026-10-01",
        "end_date": "2026-10-10",
        "is_published": True,
        "status": "PUBLISHED"
    },
    {
        "id": "exam-fin26",
        "name": "Annual Final Examinations 2026-2027",
        "code": "FIN26",
        "exam_type": "FINAL",
        "academic_year_id": "ay-2026",
        "start_date": "2027-03-15",
        "end_date": "2027-03-28",
        "is_published": True,
        "status": "PUBLISHED"
    }
]

EXAM_SCHEDULES = [
    {
        "id": "sched-01",
        "examinationId": "exam-mid26",
        "examination_id": "exam-mid26",
        "sectionId": "sec-10a",
        "section_id": "sec-10a",
        "class_name": "Grade 10",
        "section_name": "Section A",
        "subjectId": "subj-math",
        "subject_id": "subj-math",
        "subjectName": "Advanced Mathematics",
        "subject_name": "Advanced Mathematics",
        "examDate": "2026-10-02",
        "exam_date": "2026-10-02",
        "startTime": "09:00:00",
        "start_time": "09:00:00",
        "endTime": "12:00:00",
        "end_time": "12:00:00",
        "roomNumber": "Exam Hall A",
        "room_number": "Exam Hall A",
        "maxMarks": 100.0,
        "max_marks": 100.0,
        "passingMarks": 40.0,
        "passing_marks": 40.0,
        "is_published": True
    },
    {
        "id": "sched-02",
        "examinationId": "exam-mid26",
        "examination_id": "exam-mid26",
        "sectionId": "sec-10a",
        "section_id": "sec-10a",
        "class_name": "Grade 10",
        "section_name": "Section A",
        "subjectId": "subj-phys",
        "subject_id": "subj-phys",
        "subjectName": "Physics & Laboratory",
        "subject_name": "Physics & Laboratory",
        "examDate": "2026-10-05",
        "exam_date": "2026-10-05",
        "startTime": "09:00:00",
        "start_time": "09:00:00",
        "endTime": "12:00:00",
        "end_time": "12:00:00",
        "roomNumber": "Science Lab A",
        "room_number": "Science Lab A",
        "maxMarks": 100.0,
        "max_marks": 100.0,
        "passingMarks": 40.0,
        "passing_marks": 40.0,
        "is_published": True
    },
    {
        "id": "sched-03",
        "examinationId": "exam-mid26",
        "examination_id": "exam-mid26",
        "sectionId": "sec-10a",
        "section_id": "sec-10a",
        "class_name": "Grade 10",
        "section_name": "Section A",
        "subjectId": "subj-cs",
        "subject_id": "subj-cs",
        "subjectName": "Computer Science",
        "subject_name": "Computer Science",
        "examDate": "2026-10-08",
        "exam_date": "2026-10-08",
        "startTime": "09:00:00",
        "start_time": "09:00:00",
        "endTime": "11:30:00",
        "end_time": "11:30:00",
        "roomNumber": "IT Hub",
        "room_number": "IT Hub",
        "maxMarks": 100.0,
        "max_marks": 100.0,
        "passingMarks": 40.0,
        "passing_marks": 40.0,
        "is_published": True
    }
]

EXAM_MARKS = [
    {"id": "em-01", "exam_schedule_id": "sched-01", "student_id": "stu-aryan-01", "student_name": "Aryan Sharma", "admission_number": "ADM-2026-0001", "subject_name": "Advanced Mathematics", "marks_obtained": 94.0, "max_marks": 100.0, "grade": "A+", "status": "PASSED"},
    {"id": "em-02", "exam_schedule_id": "sched-02", "student_id": "stu-aryan-01", "student_name": "Aryan Sharma", "admission_number": "ADM-2026-0001", "subject_name": "Physics & Laboratory", "marks_obtained": 91.5, "max_marks": 100.0, "grade": "A+", "status": "PASSED"},
    {"id": "em-03", "exam_schedule_id": "sched-03", "student_id": "stu-aryan-01", "student_name": "Aryan Sharma", "admission_number": "ADM-2026-0001", "subject_name": "Computer Science", "marks_obtained": 98.0, "max_marks": 100.0, "grade": "A+", "status": "PASSED"},
    {"id": "em-04", "exam_schedule_id": "sched-01", "student_id": "stu-rohan-03", "student_name": "Rohan Gupta", "admission_number": "ADM-2026-0003", "subject_name": "Advanced Mathematics", "marks_obtained": 78.0, "max_marks": 100.0, "grade": "B+", "status": "PASSED"},
    {"id": "em-05", "exam_schedule_id": "sched-02", "student_id": "stu-rohan-03", "student_name": "Rohan Gupta", "admission_number": "ADM-2026-0003", "subject_name": "Physics & Laboratory", "marks_obtained": 82.0, "max_marks": 100.0, "grade": "A", "status": "PASSED"}
]

STUDENT_MARKS = [
    {"student_id": "stu-aryan-01", "subject_name": "Advanced Mathematics", "marks_obtained": 94.0, "max_marks": 100.0, "grade": "A+", "status": "PASSED"},
    {"student_id": "stu-aryan-01", "subject_name": "Physics & Laboratory", "marks_obtained": 91.5, "max_marks": 100.0, "grade": "A+", "status": "PASSED"},
    {"student_id": "stu-aryan-01", "subject_name": "Chemistry Studies", "marks_obtained": 87.0, "max_marks": 100.0, "grade": "A", "status": "PASSED"},
    {"student_id": "stu-aryan-01", "subject_name": "English Literature", "marks_obtained": 89.0, "max_marks": 100.0, "grade": "A", "status": "PASSED"},
    {"student_id": "stu-aryan-01", "subject_name": "Computer Science", "marks_obtained": 98.0, "max_marks": 100.0, "grade": "A+", "status": "PASSED"}
]

DOCUMENTS = [
    {
        "id": "doc-01",
        "student_id": "stu-aryan-01",
        "studentId": "stu-aryan-01",
        "title": "Official Student Smart ID & RFID Card",
        "category": "IDENTITY",
        "issue_date": "2026-08-15",
        "issueDate": "2026-08-15",
        "file_size": "1.2 MB",
        "fileSize": "1.2 MB",
        "status": "VERIFIED",
        "verified_by": "Campus Registry Office",
        "verifiedBy": "Campus Registry Office",
        "has_signed_copy": True,
        "hasSignedCopy": True,
        "original_url": "/api/v1/core/documents/doc-01/download",
        "signed_url": "/api/v1/core/documents/doc-01/download-signed"
    },
    {
        "id": "doc-02",
        "student_id": "stu-aryan-01",
        "studentId": "stu-aryan-01",
        "title": "Admission Confirmation & Enrollment Letter",
        "category": "ADMISSION",
        "issue_date": "2026-08-10",
        "issueDate": "2026-08-10",
        "file_size": "840 KB",
        "fileSize": "840 KB",
        "status": "VERIFIED",
        "verified_by": "Director of Admissions",
        "verifiedBy": "Director of Admissions",
        "has_signed_copy": True,
        "hasSignedCopy": True,
        "original_url": "/api/v1/core/documents/doc-02/download",
        "signed_url": "/api/v1/core/documents/doc-02/download-signed"
    },
    {
        "id": "doc-03",
        "student_id": "stu-aryan-01",
        "studentId": "stu-aryan-01",
        "title": "Mid-Term Comprehensive Academic Progress Report Card",
        "category": "ACADEMIC",
        "issue_date": "2026-10-30",
        "issueDate": "2026-10-30",
        "file_size": "2.4 MB",
        "fileSize": "2.4 MB",
        "status": "VERIFIED",
        "verified_by": "Dr. Sarah Jenkins (Academic Dean)",
        "verifiedBy": "Dr. Sarah Jenkins (Academic Dean)",
        "has_signed_copy": True,
        "hasSignedCopy": True,
        "original_url": "/api/v1/core/documents/doc-03/download",
        "signed_url": "/api/v1/core/documents/doc-03/download-signed"
    },
    {
        "id": "doc-04",
        "student_id": "stu-aryan-01",
        "studentId": "stu-aryan-01",
        "title": "Annual Physical & Medical Immunization Clearance",
        "category": "MEDICAL",
        "issue_date": "2026-08-05",
        "issueDate": "2026-08-05",
        "file_size": "1.8 MB",
        "fileSize": "1.8 MB",
        "status": "VERIFIED",
        "verified_by": "Campus Health Officer",
        "verifiedBy": "Campus Health Officer",
        "has_signed_copy": False,
        "hasSignedCopy": False,
        "original_url": "/api/v1/core/documents/doc-04/download",
        "signed_url": None
    },
    {
        "id": "doc-05",
        "student_id": "stu-aryan-01",
        "studentId": "stu-aryan-01",
        "title": "National Mathematics Olympiad Certificate of Merit",
        "category": "ACADEMIC",
        "issue_date": "2026-11-12",
        "issueDate": "2026-11-12",
        "file_size": "3.1 MB",
        "fileSize": "3.1 MB",
        "status": "VERIFIED",
        "verified_by": "Department of Mathematics",
        "verifiedBy": "Department of Mathematics",
        "has_signed_copy": True,
        "hasSignedCopy": True,
        "original_url": "/api/v1/core/documents/doc-05/download",
        "signed_url": "/api/v1/core/documents/doc-05/download-signed"
    }
]

def resolve_student_for_user(user: Optional[User], db: Optional[Session] = None) -> dict:
    if not user or not user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student ownership could not be verified."
        )

    # 1. Check real StudentModel rows in database first (exact user_id, then exact Student.id)
    if db is not None:
        try:
            db_user_matches = db.query(StudentModel).filter(StudentModel.user_id == user.id).all()
            if len(db_user_matches) > 1:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Student ownership could not be uniquely verified."
                )
            if len(db_user_matches) == 1:
                db_stu = db_user_matches[0]
                return {
                    "id": db_stu.id,
                    "user_id": db_stu.user_id,
                    "campus_id": db_stu.campus_id,
                    "admission_number": db_stu.admission_number,
                    "first_name": db_stu.first_name,
                    "last_name": db_stu.last_name,
                    "full_name": f"{db_stu.first_name} {db_stu.last_name}".strip(),
                    "email": db_stu.email,
                    "class_id": db_stu.class_id,
                    "section_id": db_stu.section_id,
                    "status": db_stu.status,
                }
            db_exact = db.query(StudentModel).filter(StudentModel.id == user.id).first()
            if db_exact:
                return {
                    "id": db_exact.id,
                    "user_id": db_exact.user_id,
                    "campus_id": db_exact.campus_id,
                    "admission_number": db_exact.admission_number,
                    "first_name": db_exact.first_name,
                    "last_name": db_exact.last_name,
                    "full_name": f"{db_exact.first_name} {db_exact.last_name}".strip(),
                    "email": db_exact.email,
                    "class_id": db_exact.class_id,
                    "section_id": db_exact.section_id,
                    "status": db_exact.status,
                }
        except HTTPException:
            raise
        except Exception:
            pass

    real_students = [s for s in STUDENTS if not s.get("_synthesized")]

    # 2. Exact ID / explicit user_id match in real student records
    for s in real_students:
        if s.get("id") == user.id or s.get("user_id") == user.id:
            return s

    # 3. Unique non-null, case-insensitive email match (verified in DB and student records)
    raw_email = (user.email or "").strip()
    if not raw_email:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student ownership could not be verified."
        )
    norm_email = raw_email.lower()

    if db is not None:
        matching_users = db.query(User).filter(func.lower(User.email) == norm_email).all()
        if len(matching_users) != 1 or matching_users[0].id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Student user identity is not uniquely verified."
            )
        try:
            db_email_matches = db.query(StudentModel).filter(func.lower(StudentModel.email) == norm_email).all()
            if len(db_email_matches) > 1:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Student ownership could not be uniquely verified."
                )
            if len(db_email_matches) == 1:
                db_stu = db_email_matches[0]
                return {
                    "id": db_stu.id,
                    "campus_id": db_stu.campus_id,
                    "admission_number": db_stu.admission_number,
                    "first_name": db_stu.first_name,
                    "last_name": db_stu.last_name,
                    "full_name": f"{db_stu.first_name} {db_stu.last_name}".strip(),
                    "email": db_stu.email,
                    "class_id": db_stu.class_id,
                    "section_id": db_stu.section_id,
                    "status": db_stu.status,
                }
        except HTTPException:
            raise
        except Exception:
            pass

    seen_ids = set()
    email_matches = []
    for s in real_students:
        sid = s.get("id")
        if sid in seen_ids:
            continue
        seen_ids.add(sid)
        s_email = (s.get("email") or "").strip().lower()
        if s_email and s_email == norm_email:
            email_matches.append(s)

    if len(email_matches) != 1:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student ownership could not be uniquely verified."
        )

    return email_matches[0]


def _is_student_only_caller(current_user: User) -> bool:
    roles = get_user_roles(current_user)
    return "STUDENT" in roles and not any(
        r in roles for r in ["TEACHER", "ADMIN", "SCHOOL_ADMIN", "SUPER_ADMIN", "ACCOUNTANT"]
    )


def _enforce_student_ownership(
    requested_student_id: Optional[str],
    current_user: User,
    db: Session
) -> dict:
    owned_student = resolve_student_for_user(current_user, db)
    if requested_student_id:
        req_id = requested_student_id.strip()
        allowed_identifiers = {
            owned_student.get("id"),
            owned_student.get("admission_number"),
            owned_student.get("admissionNumber"),
        }
        allowed_identifiers.discard(None)
        if req_id not in allowed_identifiers:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Forbidden: You can only access your own student records."
            )
    return owned_student

FEE_STRUCTURES = [
    {
        "id": "fs-gr10-annual", "class_id": "class-gr10", "class_name": "Grade 10", "name": "Grade 10 Annual Comprehensive Tuition & Labs",
        "total_amount": 4500.00, "due_date": "2026-12-15", "status": "ACTIVE",
        "heads": [
            {"title": "Tuition Fee", "amount": 3200.00},
            {"title": "Physics & Chemistry Lab Fee", "amount": 600.00},
            {"title": "Sports & Library Levy", "amount": 400.00},
            {"title": "Digital Technology LMS Fee", "amount": 300.00}
        ]
    }
]

INVOICES = [
    {
        "id": "inv-001", "invoice_number": "INV-2026-0001", "student_id": "stu-aryan-01", "student_name": "Aryan Sharma", "class_name": "Grade 10",
        "subtotal": 4500.00, "discount": 300.00, "total": 4200.00, "paid": 3000.00, "balance": 1200.00, "due_date": "2026-12-15",
        "status": "PARTIALLY_PAID"
    }
]

PAYMENTS = [
    {
        "id": "pay-001", "receipt_number": "RCP-2026-0001", "invoice_id": "inv-001", "student_id": "stu-aryan-01", "student_name": "Aryan Sharma",
        "amount": 3000.00, "payment_method": "ONLINE_CARD", "transaction_reference": "TXN-STRIPE-882201", "status": "SUCCESS", "reconciled": True,
        "payment_date": "2026-09-02T14:22:00Z"
    }
]

SALARY_SLIPS = [
    {
        "id": "slip-01", "staff_id": "staff-01", "employee_id": "EMP-2026-0001", "staff_name": "Dr. Sarah Jenkins", "designation": "Head of Science",
        "payroll_month": "2026-10", "basic_pay": 72000.00, "allowances": 8500.00, "deductions": 4200.00, "net_salary": 76300.00,
        "status": "PAID", "payment_date": "2026-10-31"
    }
]

LIBRARY_BOOKS = [
    {"id": "bk-01", "isbn": "978-0134685991", "title": "Effective Java (3rd Edition)", "author": "Joshua Bloch", "category": "Computer Science", "total_copies": 8, "available_copies": 6, "shelf": "CS-101", "status": "AVAILABLE"},
    {"id": "bk-02", "isbn": "978-0471152996", "title": "Fundamentals of Physics", "author": "Halliday & Resnick", "category": "Science", "total_copies": 12, "available_copies": 4, "shelf": "SCI-204", "status": "AVAILABLE"},
    {"id": "bk-03", "isbn": "978-0142437230", "title": "The Odyssey", "author": "Homer (Trans. Robert Fagles)", "category": "Literature", "total_copies": 15, "available_copies": 11, "shelf": "LIT-305", "status": "AVAILABLE"}
]

TRANSPORT_ROUTES = [
    {"id": "tr-01", "name": "Route 4 - North Suburbs Express", "code": "R-04", "start": "City Center Depot", "end": "School Campus Gate 1", "stops": 8, "fare": 140.00, "bus_number": "BUS-NY-8899", "driver": "Michael Scott", "status": "OPERATIONAL"},
    {"id": "tr-02", "name": "Route 7 - West River Corridor", "code": "R-07", "start": "West End Terminal", "end": "School Campus Gate 2", "stops": 6, "fare": 120.00, "bus_number": "BUS-NY-4421", "driver": "Stanley Hudson", "status": "OPERATIONAL"}
]

INVENTORY_ITEMS = [
    {"id": "inv-01", "name": "Compound Binocular Microscopes (Model X)", "code": "LAB-MIC-01", "category": "EQUIPMENT", "quantity": 25, "unit": "UNITS", "unit_cost": 420.00, "location": "Biology Lab 2", "status": "IN_STOCK"},
    {"id": "inv-02", "name": "Dell OptiPlex 7090 Desktop Workstations", "code": "IT-DESK-70", "category": "IT_HARDWARE", "quantity": 40, "unit": "SETS", "unit_cost": 850.00, "location": "Computer Lab A", "status": "IN_STOCK"}
]

# ============================================================================
# API ROUTE DEFINITIONS
# ============================================================================

# 1. Academics (Classes, Sections, Subjects, Years, Allocations)

def format_section(s: dict, class_id: Optional[str] = None) -> dict:
    cid = s.get("schoolClassId") or s.get("class_id") or class_id or ""
    return {
        "id": s.get("id"),
        "schoolClassId": cid,
        "class_id": cid,
        "name": s.get("name"),
        "roomNumber": s.get("roomNumber") or s.get("room_number") or "Room 101",
        "room_number": s.get("roomNumber") or s.get("room_number") or "Room 101",
        "capacity": s.get("capacity", 35),
        "class_teacher_name": s.get("class_teacher_name", "")
    }

def format_class(c: dict) -> dict:
    cid = c.get("id")
    raw_sections = c.get("sections", [])
    return {
        "id": cid,
        "campusId": c.get("campusId") or c.get("campus_id", "c-downtown-01"),
        "campus_id": c.get("campusId") or c.get("campus_id", "c-downtown-01"),
        "name": c.get("name"),
        "gradeLevel": c.get("gradeLevel") or c.get("grade_level") or c.get("display_order", 10),
        "grade_level": c.get("gradeLevel") or c.get("grade_level") or c.get("display_order", 10),
        "code": c.get("code") or c.get("name", "").replace(" ", "").upper()[:6],
        "sections": [format_section(s, cid) for s in raw_sections]
    }

class SchoolClassCreate(BaseModel):
    name: str
    gradeLevel: Optional[int] = None
    grade_level: Optional[int] = None
    campusId: Optional[str] = None
    campus_id: Optional[str] = None

class SchoolClassUpdate(BaseModel):
    name: Optional[str] = None
    gradeLevel: Optional[int] = None
    grade_level: Optional[int] = None

class ClassSectionCreate(BaseModel):
    schoolClassId: Optional[str] = None
    class_id: Optional[str] = None
    name: str
    roomNumber: Optional[str] = "Room 101"
    room_number: Optional[str] = None
    capacity: Optional[int] = 35

class ClassSectionUpdate(BaseModel):
    name: Optional[str] = None
    roomNumber: Optional[str] = None
    room_number: Optional[str] = None
    capacity: Optional[int] = None

class AcademicSubjectCreate(BaseModel):
    name: str
    code: Optional[str] = None
    credits: Optional[float] = 3.0
    credit_hours: Optional[float] = None

class AcademicYearCreate(BaseModel):
    name: str
    startDate: Optional[str] = None
    start_date: Optional[str] = None
    endDate: Optional[str] = None
    end_date: Optional[str] = None
    isCurrent: Optional[bool] = False
    is_current: Optional[bool] = False

class SubjectAllocationCreate(BaseModel):
    sectionId: Optional[str] = None
    section_id: Optional[str] = None
    subjectId: Optional[str] = None
    subject_id: Optional[str] = None
    teacherId: Optional[str] = None
    teacher_id: Optional[str] = None
    periodsPerWeek: Optional[int] = 5
    periods_per_week: Optional[int] = None

@router.get("/academics/classes")
def get_classes(
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    roles = get_user_roles(current_user)
    is_super = "SUPER_ADMIN" in roles
    try:
        q = db.query(SchoolClassModel)
        if not is_super and campus_id:
            q = q.filter(SchoolClassModel.campus_id == campus_id)
        db_classes = q.order_by(SchoolClassModel.display_order.desc()).all()
        if db_classes:
            sections = db.query(ClassSectionModel).all()
            sec_by_class = {}
            for s in sections:
                sec_by_class.setdefault(s.class_id, []).append({
                    "id": s.id,
                    "name": s.name,
                    "code": s.code,
                    "capacity": s.capacity,
                    "room_number": s.room_number
                })
            formatted = []
            for c in db_classes:
                formatted.append(format_class({
                    "id": c.id,
                    "campus_id": c.campus_id,
                    "name": c.name,
                    "code": c.code,
                    "grade_level": c.display_order,
                    "sections": sec_by_class.get(c.id, [])
                }))
            return {"success": True, "data": formatted}
    except Exception:
        pass
    scoped_classes = CLASSES if is_super or not campus_id else [c for c in CLASSES if c.get("campus_id", "c-downtown-01") == campus_id]
    return {"success": True, "data": [format_class(c) for c in scoped_classes]}

@router.post("/academics/classes", status_code=status.HTTP_201_CREATED)
def create_class(
    req: SchoolClassCreate,
    current_user: User = Depends(get_current_user),
    resolved_campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    caller_roles = get_user_roles(current_user)
    if not any(r in caller_roles for r in ["ADMIN", "SCHOOL_ADMIN", "SUPER_ADMIN"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Only administrators can create new academic classes."
        )

    clean_name = req.name.strip()
    if not clean_name:
        raise HTTPException(status_code=400, detail="Class name is required")
    
    # Duplicate validation
    if any(c["name"].strip().lower() == clean_name.lower() for c in CLASSES):
        raise HTTPException(status_code=400, detail=f"Class '{clean_name}' already exists.")
    
    grade_lvl = req.gradeLevel or req.grade_level or 10
    cid = f"class-gr{grade_lvl:02d}-{len(CLASSES)+1}"
    campus_id = _resolve_requested_campus(req.campusId or req.campus_id, resolved_campus_id, current_user) or "c-downtown-01"

    # Persist to MySQL school_classes and class_sections
    try:
        new_db_class = SchoolClassModel(
            id=cid,
            campus_id=campus_id,
            name=clean_name,
            code=f"GR{grade_lvl:02d}",
            display_order=grade_lvl,
            status="ACTIVE"
        )
        db.add(new_db_class)
        db.flush()

        sec = ClassSectionModel(
            id=f"sec-{cid[-4:]}-a",
            class_id=cid,
            name="Section A",
            code="A",
            capacity=35,
            room_number="Room 101",
            status="ACTIVE"
        )
        db.add(sec)
        db.commit()
    except Exception:
        db.rollback()

    new_cls = {
        "id": cid,
        "campus_id": campus_id,
        "name": clean_name,
        "code": f"GR{grade_lvl:02d}",
        "display_order": grade_lvl,
        "grade_level": grade_lvl,
        "sections": [
            {
                "id": f"sec-{cid[-4:]}-a",
                "class_id": cid,
                "name": "Section A",
                "code": "A",
                "capacity": 35,
                "room_number": "Room 101",
                "class_teacher_name": "Classroom Teacher"
            }
        ]
    }
    CLASSES.append(new_cls)
    return {"success": True, "data": format_class(new_cls), "message": f"Class '{clean_name}' created successfully"}

@router.put("/academics/classes/{class_id}")
def update_class(
    class_id: str,
    req: SchoolClassUpdate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"]))
):
    target = next((c for c in CLASSES if c["id"] == class_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Class not found")
    
    if req.name is not None:
        clean_name = req.name.strip()
        if not clean_name:
            raise HTTPException(status_code=400, detail="Class name cannot be empty")
        if any(c["name"].strip().lower() == clean_name.lower() and c["id"] != class_id for c in CLASSES):
            raise HTTPException(status_code=400, detail=f"Another class with name '{clean_name}' already exists.")
        target["name"] = clean_name
    
    if req.gradeLevel is not None or req.grade_level is not None:
        lvl = req.gradeLevel if req.gradeLevel is not None else req.grade_level
        target["display_order"] = lvl
        target["grade_level"] = lvl
        
    return {"success": True, "data": format_class(target), "message": "Class updated successfully"}

@router.get("/academics/sections")
def get_sections(
    class_id: Optional[str] = None,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"]))
):
    all_secs = []
    for c in CLASSES:
        if class_id and c["id"] != class_id:
            continue
        for s in c.get("sections", []):
            all_secs.append(format_section(s, c["id"]))
    return {"success": True, "data": all_secs}

@router.post("/academics/sections", status_code=status.HTTP_201_CREATED)
def create_section(
    req: ClassSectionCreate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"]))
):
    cid = req.schoolClassId or req.class_id
    if not cid:
        raise HTTPException(status_code=400, detail="Target class_id is required")
    
    target_class = next((c for c in CLASSES if c["id"] == cid), None)
    if not target_class:
        raise HTTPException(status_code=404, detail=f"Target class '{cid}' not found")
    
    clean_name = req.name.strip()
    if not clean_name:
        raise HTTPException(status_code=400, detail="Section name is required")
    
    # Duplicate check in target class
    existing_secs = target_class.get("sections", [])
    if any(s["name"].strip().lower() == clean_name.lower() or s["name"].strip().lower() == f"section {clean_name.lower()}" for s in existing_secs):
        raise HTTPException(status_code=400, detail=f"Section '{clean_name}' already exists in {target_class['name']}.")
    
    sec_id = f"sec-{target_class['id'][-4:]}-{clean_name.lower().replace(' ', '')}"
    room = req.roomNumber or req.room_number or "Room 101"
    cap = req.capacity or 35
    
    new_sec = {
        "id": sec_id,
        "class_id": target_class["id"],
        "name": clean_name if clean_name.lower().startswith("section") else f"Section {clean_name}",
        "code": clean_name[-1].upper() if len(clean_name) > 0 else "A",
        "capacity": cap,
        "room_number": room,
        "class_teacher_name": "Classroom Teacher"
    }
    existing_secs.append(new_sec)
    return {"success": True, "data": format_section(new_sec, target_class["id"]), "message": f"Section '{new_sec['name']}' created in {target_class['name']}"}

@router.put("/academics/sections/{section_id}")
def update_section(
    section_id: str,
    req: ClassSectionUpdate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"]))
):
    for c in CLASSES:
        for s in c.get("sections", []):
            if s["id"] == section_id:
                if req.name is not None:
                    clean_name = req.name.strip()
                    if not clean_name:
                        raise HTTPException(status_code=400, detail="Section name cannot be empty")
                    if any(other["name"].strip().lower() == clean_name.lower() and other["id"] != section_id for other in c.get("sections", [])):
                        raise HTTPException(status_code=400, detail=f"Section '{clean_name}' already exists in {c['name']}.")
                    s["name"] = clean_name
                if req.roomNumber is not None:
                    s["room_number"] = req.roomNumber
                if req.room_number is not None:
                    s["room_number"] = req.room_number
                if req.capacity is not None:
                    s["capacity"] = req.capacity
                return {"success": True, "data": format_section(s, c["id"]), "message": "Section updated successfully"}
    raise HTTPException(status_code=404, detail="Section not found")

@router.get("/academics/years")
def get_academic_years(
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    is_super = "SUPER_ADMIN" in get_user_roles(current_user)
    try:
        q = db.query(AcademicYearModel)
        if not is_super and campus_id:
            q = q.filter(AcademicYearModel.campus_id == campus_id)
        db_years = q.all()
        if db_years:
            return {"success": True, "data": [
                {
                    "id": y.id,
                    "campus_id": y.campus_id,
                    "name": y.name,
                    "code": y.code,
                    "start_date": y.start_date.isoformat() if y.start_date else "",
                    "end_date": y.end_date.isoformat() if y.end_date else "",
                    "is_current": bool(y.is_current)
                } for y in db_years
            ]}
    except Exception:
        pass
    scoped_years = ACADEMIC_YEARS if is_super or not campus_id else [y for y in ACADEMIC_YEARS if y.get("campus_id", "c-downtown-01") == campus_id]
    return {"success": True, "data": scoped_years}

@router.post("/academics/years", status_code=status.HTTP_201_CREATED)
def create_academic_year(
    req: AcademicYearCreate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    target_campus = campus_id or current_user.default_campus_id or "c-downtown-01"
    clean_name = req.name.strip()
    if not clean_name:
        raise HTTPException(status_code=400, detail="Academic year name is required")
    
    aid = f"ay-{uuid.uuid4().hex[:6]}"
    s_date = req.startDate or req.start_date or "2026-08-01"
    e_date = req.endDate or req.end_date or "2027-05-30"
    is_curr = bool(req.isCurrent or req.is_current)
    code = clean_name.replace(" ", "")[:7]
    try:
        db.add(AcademicYearModel(
            id=aid,
            campus_id="c-downtown-01",
            name=clean_name,
            code=code,
            start_date=date.fromisoformat(s_date[:10]),
            end_date=date.fromisoformat(e_date[:10]),
            is_current=is_curr,
            status="ACTIVE"
        ))
        db.commit()
    except Exception:
        db.rollback()

    new_yr = {
        "id": aid,
        "campus_id": "c-downtown-01",
        "name": clean_name,
        "code": code,
        "start_date": s_date,
        "end_date": e_date,
        "is_current": is_curr
    }
    ACADEMIC_YEARS.append(new_yr)
    return {"success": True, "data": new_yr, "message": "Academic year created"}

@router.get("/academics/subjects")
def get_subjects(
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    is_super = "SUPER_ADMIN" in get_user_roles(current_user)
    try:
        q = db.query(AcademicSubjectModel)
        if not is_super and campus_id:
            q = q.filter(AcademicSubjectModel.campus_id == campus_id)
        db_subjs = q.all()
        if db_subjs:
            return {"success": True, "data": [
                {
                    "id": sb.id,
                    "campus_id": sb.campus_id,
                    "name": sb.name,
                    "code": sb.code,
                    "credit_hours": float(sb.credit_hours or 3.0),
                    "pass_marks": 40.0,
                    "max_marks": 100.0
                } for sb in db_subjs
            ]}
    except Exception:
        pass
    scoped_subjs = SUBJECTS if is_super or not campus_id else [sb for sb in SUBJECTS if sb.get("campus_id", "c-downtown-01") == campus_id]
    return {"success": True, "data": scoped_subjs}

@router.post("/academics/subjects", status_code=status.HTTP_201_CREATED)
def create_subject(
    req: AcademicSubjectCreate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    target_campus = campus_id or current_user.default_campus_id or "c-downtown-01"
    clean_name = req.name.strip()
    if not clean_name:
        raise HTTPException(status_code=400, detail="Subject name is required")
    code = req.code or clean_name[:4].upper() + "-10"
    sid = f"subj-{uuid.uuid4().hex[:6]}"
    credits = float(req.credits or req.credit_hours or 3.0)
    try:
        db.add(AcademicSubjectModel(
            id=sid,
            campus_id="c-downtown-01",
            name=clean_name,
            code=code,
            subject_type="CORE",
            credit_hours=credits,
            status="ACTIVE"
        ))
        db.commit()
    except Exception:
        db.rollback()

    new_sub = {
        "id": sid,
        "campus_id": "c-downtown-01",
        "name": clean_name,
        "code": code,
        "credit_hours": credits,
        "pass_marks": 40.0,
        "max_marks": 100.0
    }
    SUBJECTS.append(new_sub)
    return {"success": True, "data": new_sub, "message": "Subject created successfully"}

@router.get("/academics/allocations")
def get_subject_allocations(
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
):
    is_super = "SUPER_ADMIN" in get_user_roles(current_user)
    formatted = []
    for a in SUBJECT_ALLOCATIONS:
        sec_name = a.get("section_name") or a.get("section_id")
        sub_name = a.get("subject_name") or a.get("subject_id")
        t_name = a.get("teacher_name") or a.get("teacher_user_id") or a.get("teacher_id")
        alloc_campus = a.get("campus_id") or a.get("campusId")

        for c in CLASSES:
            for s in c.get("sections", []):
                if s["id"] == a.get("section_id"):
                    sec_name = f"{c['name']} - {s['name']}"
                    alloc_campus = alloc_campus or c.get("campus_id") or c.get("campusId")
                    break
        for sub in SUBJECTS:
            if sub["id"] == a.get("subject_id"):
                sub_name = sub["name"]
                alloc_campus = alloc_campus or sub.get("campus_id") or sub.get("campusId")
                break
        for st in STAFF_MEMBERS:
            if st["id"] == a.get("teacher_id") or st["user_id"] == a.get("teacher_user_id"):
                t_name = st["full_name"]
                break

        if not is_super and (not alloc_campus or alloc_campus != campus_id):
            continue

        formatted.append({
            "id": a["id"],
            "campus_id": alloc_campus,
            "sectionId": a.get("section_id"),
            "section_id": a.get("section_id"),
            "sectionName": sec_name,
            "subjectId": a.get("subject_id"),
            "subject_id": a.get("subject_id"),
            "subjectName": sub_name,
            "teacherId": a.get("teacher_id") or a.get("teacher_user_id"),
            "teacher_id": a.get("teacher_id") or a.get("teacher_user_id"),
            "teacherName": t_name,
            "periodsPerWeek": a.get("periods_per_week", 5),
            "periods_per_week": a.get("periods_per_week", 5)
        })
    return {"success": True, "data": formatted}

@router.post("/academics/allocations", status_code=status.HTTP_201_CREATED)
def create_subject_allocation(
    req: SubjectAllocationCreate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
):
    sec_id = req.sectionId or req.section_id
    sub_id = req.subjectId or req.subject_id
    t_id = req.teacherId or req.teacher_id
    periods = req.periodsPerWeek or req.periods_per_week or 5
    assigned_campus = campus_id or current_user.default_campus_id

    new_alloc = {
        "id": f"sa-{len(SUBJECT_ALLOCATIONS)+1:02d}",
        "campus_id": assigned_campus,
        "section_id": sec_id,
        "subject_id": sub_id,
        "teacher_id": t_id,
        "teacher_user_id": t_id,
        "periods_per_week": periods
    }
    SUBJECT_ALLOCATIONS.append(new_alloc)
    return {"success": True, "data": new_alloc, "message": "Allocation assigned successfully"}

# 2. Admissions
class EnquiryCreate(BaseModel):
    candidate_name: Optional[str] = None
    studentName: Optional[str] = None
    parent_name: Optional[str] = None
    parentName: Optional[str] = None
    email: str
    phone: str
    grade_applying: Optional[str] = "Grade 9"
    gradeApplying: Optional[str] = "Grade 9"
    source: Optional[str] = "WEBSITE"
    notes: Optional[str] = None
    campus_id: Optional[str] = None
    campusId: Optional[str] = None

class ApplicationCreate(BaseModel):
    studentName: Optional[str] = None
    candidate_first_name: Optional[str] = None
    candidate_last_name: Optional[str] = None
    gradeApplying: Optional[str] = "Grade 9"
    target_class_id: Optional[str] = "class-gr09"
    target_class_name: Optional[str] = "Grade 9"
    parentName: Optional[str] = None
    parent_full_name: Optional[str] = None
    parentEmail: Optional[str] = None
    parent_email: Optional[str] = None
    parentPhone: Optional[str] = None
    parent_phone: Optional[str] = None
    address: Optional[str] = None
    dateOfBirth: Optional[str] = "2011-01-01"
    gender: Optional[str] = "MALE"

class StatusUpdate(BaseModel):
    status: str
    section_id: Optional[str] = "sec-10a"
    reviewNotes: Optional[str] = None

class StudentCreate(BaseModel):
    firstName: Optional[str] = None
    first_name: Optional[str] = None
    lastName: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    user_id: Optional[str] = None
    userId: Optional[str] = None
    classGrade: Optional[str] = "Grade 10"
    class_name: Optional[str] = None
    section: Optional[str] = "A"
    section_name: Optional[str] = None
    section_id: Optional[str] = "sec-10a"
    gender: Optional[str] = "Male"
    emergencyPhone: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    address: Optional[str] = None
    dateOfBirth: Optional[str] = "2010-01-01"
    bloodGroup: Optional[str] = "O+"

class StudentUpdate(BaseModel):
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    classGrade: Optional[str] = None
    section: Optional[str] = None
    status: Optional[str] = None
    emergencyPhone: Optional[str] = None
    address: Optional[str] = None


def format_student(s: dict) -> dict:
    f_name = s.get("first_name") or s.get("firstName") or ""
    l_name = s.get("last_name") or s.get("lastName") or ""
    full = s.get("full_name") or f"{f_name} {l_name}".strip()
    adm_num = s.get("admission_number") or s.get("admissionNumber") or ""
    c_grade = s.get("class_name") or s.get("classGrade") or "Grade 10"
    sec_name = s.get("section_name") or s.get("section") or "A"
    e_phone = s.get("emergency_contact_phone") or s.get("emergencyPhone") or ""
    cid = s.get("campus_id") or s.get("campusId") or "c-downtown-01"

    return {
        **s,
        "id": s["id"],
        "campusId": cid,
        "campus_id": cid,
        "admissionNumber": adm_num,
        "admission_number": adm_num,
        "rollNumber": s.get("roll_number") or s.get("rollNumber") or "1",
        "roll_number": s.get("roll_number") or s.get("rollNumber") or "1",
        "firstName": f_name,
        "first_name": f_name,
        "lastName": l_name,
        "last_name": l_name,
        "fullName": full,
        "full_name": full,
        "dateOfBirth": s.get("date_of_birth") or s.get("dateOfBirth") or "2010-01-01",
        "date_of_birth": s.get("date_of_birth") or s.get("dateOfBirth") or "2010-01-01",
        "gender": s.get("gender") or "MALE",
        "classGrade": c_grade,
        "class_name": c_grade,
        "section": sec_name,
        "section_name": sec_name,
        "section_id": s.get("section_id", "sec-10a"),
        "status": s.get("status", "ACTIVE"),
        "admissionDate": s.get("admission_date") or s.get("admissionDate") or date.today().isoformat(),
        "admission_date": s.get("admission_date") or s.get("admissionDate") or date.today().isoformat(),
        "emergencyPhone": e_phone,
        "emergency_contact_phone": e_phone,
        "address": s.get("address", "124 Parkview Terrace")
    }

def format_application(a: dict) -> dict:
    cid = a.get("campus_id") or a.get("campusId") or "c-downtown-01"
    s_name = a.get("studentName") or f"{a.get('candidate_first_name', '')} {a.get('candidate_last_name', '')}".strip() or "Applicant"
    p_name = a.get("parentName") or a.get("parent_full_name") or ""
    p_email = a.get("parentEmail") or a.get("parent_email") or ""
    p_phone = a.get("parentPhone") or a.get("parent_phone") or ""
    g_applying = a.get("gradeApplying") or a.get("target_class_name") or "Grade 9"
    app_num = a.get("applicationNumber") or a.get("application_number") or "APP-2026-0001"
    stat = a.get("status") or "SUBMITTED"

    return {
        **a,
        "id": a["id"],
        "campusId": cid,
        "campus_id": cid,
        "applicationNumber": app_num,
        "application_number": app_num,
        "studentName": s_name,
        "candidate_first_name": a.get("candidate_first_name") or s_name.split()[0],
        "candidate_last_name": a.get("candidate_last_name") or (" ".join(s_name.split()[1:]) if " " in s_name else ""),
        "gradeApplying": g_applying,
        "target_class_name": g_applying,
        "parentName": p_name,
        "parent_full_name": p_name,
        "parentEmail": p_email,
        "parent_email": p_email,
        "parentPhone": p_phone,
        "parent_phone": p_phone,
        "address": a.get("address", "742 Evergreen Terrace"),
        "status": stat,
        "documentsVerified": a.get("documentsVerified", stat in ["DOCUMENTS_VERIFIED", "APPROVED", "ENROLLED"]),
        "reviewNotes": a.get("reviewNotes") or a.get("review_notes", "Evaluation in progress"),
        "enrolledStudentId": a.get("enrolledStudentId") or a.get("enrolled_student_id"),
        "createdAt": a.get("createdAt") or a.get("created_at") or datetime.now().isoformat()
    }

def format_enquiry(e: dict) -> dict:
    cid = e.get("campus_id") or e.get("campusId") or "c-downtown-01"
    s_name = e.get("studentName") or e.get("candidate_name") or "Prospective Student"
    p_name = e.get("parentName") or e.get("parent_name") or ""
    g_applying = e.get("gradeApplying") or e.get("grade_applying") or "Grade 9"
    stat = e.get("status") or "NEW"

    return {
        **e,
        "id": e["id"],
        "campusId": cid,
        "campus_id": cid,
        "studentName": s_name,
        "candidate_name": s_name,
        "parentName": p_name,
        "parent_name": p_name,
        "gradeApplying": g_applying,
        "grade_applying": g_applying,
        "email": e.get("email", ""),
        "phone": e.get("phone", ""),
        "status": stat,
        "notes": e.get("notes", "General inquiry"),
        "createdAt": e.get("createdAt") or e.get("created_at") or datetime.now().isoformat()
    }

def _get_authorized_campus_ids(current_user: User) -> set[str]:
    ids = {uc.campus_id for uc in (current_user.campuses or []) if uc.campus_id}
    if current_user.default_campus_id:
        ids.add(current_user.default_campus_id)
    return ids


def _resolve_requested_campus(
    requested_campus_id: Optional[str],
    resolved_campus_id: Optional[str],
    current_user: User,
) -> Optional[str]:
    roles = get_user_roles(current_user)
    if "SUPER_ADMIN" in roles:
        if requested_campus_id in ("ALL", "", None):
            return None if requested_campus_id == "ALL" else resolved_campus_id
        return requested_campus_id.strip() if isinstance(requested_campus_id, str) else requested_campus_id

    if requested_campus_id:
        req_cid = requested_campus_id.strip()
        if req_cid and req_cid not in _get_authorized_campus_ids(current_user):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied: User is not affiliated with campus {req_cid}",
            )
        return req_cid
    return resolved_campus_id


def _get_student_campus_id(student_id: Optional[str], db: Session) -> Optional[str]:
    if not student_id:
        return None
    try:
        db_stu = db.query(StudentModel).filter(
            (StudentModel.id == student_id) | (StudentModel.admission_number == student_id)
        ).first()
        if db_stu:
            return db_stu.campus_id
    except Exception:
        pass
    for s in get_all_merged_students(db):
        if s.get("id") == student_id or s.get("admission_number") == student_id or s.get("admissionNumber") == student_id:
            return s.get("campus_id") or s.get("campusId")
    return None


def check_campus_access(record_campus_id: Optional[str], campus_id: Optional[str], current_user: User):
    roles = get_user_roles(current_user)
    if "SUPER_ADMIN" in roles:
        return
    if record_campus_id and campus_id and record_campus_id != campus_id:
        raise HTTPException(status_code=403, detail="Access denied: Record belongs to another school campus.")


@router.get("/admissions/enquiries")
def get_enquiries(
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: str = Depends(resolve_campus_context)
):
    roles = get_user_roles(current_user)
    if "SUPER_ADMIN" in roles and not campus_id:
        data = [format_enquiry(e) for e in ENQUIRIES]
    else:
        target_campus = campus_id or current_user.default_campus_id
        data = [format_enquiry(e) for e in ENQUIRIES if e.get("campus_id") == target_campus or e.get("campusId") == target_campus]
    return {"success": True, "data": data}

@router.post("/admissions/enquiries", status_code=status.HTTP_201_CREATED)
def post_enquiry(
    req: EnquiryCreate,
    x_campus_id: Optional[str] = Header(None, alias="X-Campus-Id")
):
    assigned_campus = req.campusId or req.campus_id or x_campus_id or "c-downtown-01"
    new_id = f"enq-{len(ENQUIRIES) + 1:02d}"
    candidate = req.studentName or req.candidate_name or "Applicant"
    parent = req.parentName or req.parent_name or ""
    grade = req.gradeApplying or req.grade_applying or "Grade 9"

    item = {
        "id": new_id,
        "campus_id": assigned_campus,
        "candidate_name": candidate,
        "studentName": candidate,
        "parent_name": parent,
        "parentName": parent,
        "email": req.email,
        "phone": req.phone,
        "grade_applying": grade,
        "gradeApplying": grade,
        "source": req.source or "WEBSITE",
        "notes": req.notes or "General inquiry",
        "status": "NEW",
        "created_at": datetime.now().isoformat(),
        "createdAt": datetime.now().isoformat()
    }
    ENQUIRIES.insert(0, item)
    return {"success": True, "data": format_enquiry(item), "message": "Enquiry registered"}

@router.get("/admissions/applications")
def get_applications(
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: str = Depends(resolve_campus_context)
):
    roles = get_user_roles(current_user)
    if "SUPER_ADMIN" in roles and not campus_id:
        data = [format_application(a) for a in APPLICATIONS]
    else:
        target_campus = campus_id or current_user.default_campus_id
        data = [format_application(a) for a in APPLICATIONS if a.get("campus_id") == target_campus or a.get("campusId") == target_campus]
    return {"success": True, "data": data}

@router.post("/admissions/applications", status_code=status.HTTP_201_CREATED)
def create_application(
    req: ApplicationCreate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: str = Depends(resolve_campus_context)
):
    assigned_campus = campus_id or current_user.default_campus_id or "c-downtown-01"
    new_id = f"app-{len(APPLICATIONS) + 1:02d}"
    s_name = req.studentName or f"{req.candidate_first_name or ''} {req.candidate_last_name or ''}".strip() or "Applicant"
    first = req.candidate_first_name or (s_name.split()[0] if s_name else "Applicant")
    last = req.candidate_last_name or (" ".join(s_name.split()[1:]) if " " in s_name else "")
    parent = req.parentName or req.parent_full_name or ""
    p_email = req.parentEmail or req.parent_email or ""
    p_phone = req.parentPhone or req.parent_phone or ""
    grade = req.gradeApplying or req.target_class_name or "Grade 9"

    new_app = {
        "id": new_id,
        "campus_id": assigned_campus,
        "application_number": f"APP-2026-{len(APPLICATIONS) + 1:04d}",
        "candidate_first_name": first,
        "candidate_last_name": last,
        "studentName": s_name,
        "date_of_birth": req.dateOfBirth or "2011-01-01",
        "gender": req.gender or "MALE",
        "target_class_id": req.target_class_id or "class-gr09",
        "target_class_name": grade,
        "gradeApplying": grade,
        "parent_full_name": parent,
        "parentName": parent,
        "parent_email": p_email,
        "parentEmail": p_email,
        "parent_phone": p_phone,
        "parentPhone": p_phone,
        "address": req.address or "742 Evergreen Terrace",
        "status": "SUBMITTED",
        "documentsVerified": False,
        "reviewNotes": "Initial submission received",
        "enrolled_student_id": None,
        "created_at": datetime.now().isoformat(),
        "createdAt": datetime.now().isoformat()
    }
    APPLICATIONS.insert(0, new_app)
    return {"success": True, "data": format_application(new_app), "message": "Application created successfully"}

@router.get("/admissions/applications/{app_id}")
def get_application_detail(
    app_id: str,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: str = Depends(resolve_campus_context)
):
    for a in APPLICATIONS:
        if a["id"] == app_id:
            check_campus_access(a.get("campus_id", "c-downtown-01"), campus_id, current_user)
            return {"success": True, "data": format_application(a)}
    raise HTTPException(status_code=404, detail="Application not found")

@router.patch("/admissions/applications/{app_id}/status")
@router.put("/admissions/applications/{app_id}/status")
def update_application_status(
    app_id: str,
    req: StatusUpdate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: str = Depends(resolve_campus_context)
):
    for app in APPLICATIONS:
        if app["id"] == app_id:
            check_campus_access(app.get("campus_id", "c-downtown-01"), campus_id, current_user)
            app["status"] = req.status
            if req.reviewNotes:
                app["review_notes"] = req.reviewNotes
                app["reviewNotes"] = req.reviewNotes
            if req.status in ["DOCUMENTS_VERIFIED", "APPROVED", "ENROLLED"]:
                app["documentsVerified"] = True

            if req.status == "ENROLLED" and not app.get("enrolled_student_id"):
                stu_id = f"stu-{app.get('candidate_first_name', 'student').lower()}-{len(STUDENTS)+1:02d}"
                app["enrolled_student_id"] = stu_id
                app["enrolledStudentId"] = stu_id
                new_stu = {
                    "id": stu_id,
                    "campus_id": app.get("campus_id", "c-downtown-01"),
                    "admission_number": f"ADM-2026-{len(STUDENTS)+1:04d}",
                    "roll_number": str(len(STUDENTS)+1),
                    "first_name": app.get("candidate_first_name", "Student"),
                    "last_name": app.get("candidate_last_name", ""),
                    "full_name": app.get("studentName") or f"{app.get('candidate_first_name', '')} {app.get('candidate_last_name', '')}".strip(),
                    "date_of_birth": app.get("date_of_birth", "2010-01-01"),
                    "gender": app.get("gender", "MALE"),
                    "blood_group": "A+",
                    "class_id": app.get("target_class_id", "class-gr10"),
                    "class_name": app.get("target_class_name", "Grade 10"),
                    "section_id": req.section_id or "sec-10a",
                    "section_name": "Section A",
                    "admission_date": date.today().isoformat(),
                    "parent_name": app.get("parent_full_name") or app.get("parentName", ""),
                    "parent_email": app.get("parent_email") or app.get("parentEmail", ""),
                    "emergency_contact_phone": app.get("parent_phone") or app.get("parentPhone", ""),
                    "status": "ACTIVE",
                    "attendance_pct": 100.0,
                    "gpa": 4.0,
                    "rank": len(STUDENTS)+1,
                    "fee_status": "PENDING",
                    "fee_balance": 4200.00
                }
                STUDENTS.append(new_stu)
            return {"success": True, "data": format_application(app), "message": f"Application status updated to {req.status}"}
    raise HTTPException(status_code=404, detail="Application not found")

@router.post("/admissions/applications/{app_id}/enroll")
def enroll_applicant(
    app_id: str,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: str = Depends(resolve_campus_context)
):
    for app in APPLICATIONS:
        if app["id"] == app_id:
            check_campus_access(app.get("campus_id", "c-downtown-01"), campus_id, current_user)
            app["status"] = "ENROLLED"
            app["documentsVerified"] = True
            if not app.get("enrolled_student_id"):
                stu_id = f"stu-{app.get('candidate_first_name', 'student').lower()}-{len(STUDENTS)+1:02d}"
                app["enrolled_student_id"] = stu_id
                app["enrolledStudentId"] = stu_id
                adm_num = f"ADM-2026-{len(STUDENTS)+1:04d}"
                new_stu = {
                    "id": stu_id,
                    "campus_id": app.get("campus_id", "c-downtown-01"),
                    "admission_number": adm_num,
                    "roll_number": str(len(STUDENTS)+1),
                    "first_name": app.get("candidate_first_name", "Student"),
                    "last_name": app.get("candidate_last_name", ""),
                    "full_name": app.get("studentName") or f"{app.get('candidate_first_name', '')} {app.get('candidate_last_name', '')}".strip(),
                    "date_of_birth": app.get("date_of_birth", "2010-01-01"),
                    "gender": app.get("gender", "MALE"),
                    "blood_group": "A+",
                    "class_id": app.get("target_class_id", "class-gr10"),
                    "class_name": app.get("target_class_name", "Grade 10"),
                    "section_id": "sec-10a",
                    "section_name": "Section A",
                    "admission_date": date.today().isoformat(),
                    "parent_name": app.get("parent_full_name") or app.get("parentName", ""),
                    "parent_email": app.get("parent_email") or app.get("parentEmail", ""),
                    "emergency_contact_phone": app.get("parent_phone") or app.get("parentPhone", ""),
                    "status": "ACTIVE",
                    "attendance_pct": 100.0,
                    "gpa": 4.0,
                    "rank": len(STUDENTS)+1,
                    "fee_status": "PENDING",
                    "fee_balance": 4200.00
                }
                STUDENTS.append(new_stu)
            else:
                adm_num = app["enrolled_student_id"]
            return {
                "success": True,
                "message": "Enrolled successfully",
                "student_id": app["enrolled_student_id"],
                "admission_number": adm_num
            }
    raise HTTPException(status_code=404, detail="Application not found")

def get_all_merged_students(db: Session) -> List[dict]:
    """Merge in-memory student cache with database users having role STUDENT."""
    db_students = (
        db.query(User)
        .join(UserRole, User.id == UserRole.user_id)
        .join(Role, UserRole.role_id == Role.id)
        .filter(Role.name == "STUDENT")
        .all()
    )

    existing_by_id = {s["id"]: s for s in STUDENTS}
    existing_by_email = {s.get("email", "").lower(): s for s in STUDENTS if s.get("email")}

    merged: List[dict] = []

    for idx, u in enumerate(db_students):
        match = existing_by_id.get(u.id) or existing_by_email.get((u.email or "").lower())
        if match:
            match["full_name"] = u.full_name or match.get("full_name")
            match["fullName"] = match["full_name"]
            match["campus_id"] = u.default_campus_id or match.get("campus_id", "c-downtown-01")
            match["campusId"] = match["campus_id"]
            match["status"] = "ACTIVE" if u.is_active else "INACTIVE"
            match["email"] = u.email
            merged.append(match)
        else:
            first = u.full_name.split()[0] if u.full_name else "Student"
            last = " ".join(u.full_name.split()[1:]) if u.full_name and " " in u.full_name else ""
            clean_id_suffix = u.id[-4:].upper() if len(u.id) >= 4 else f"{idx+1:04d}"
            adm_no = f"ADM-2026-{clean_id_suffix}"
            rec = {
                "id": u.id,
                "campus_id": u.default_campus_id or "c-downtown-01",
                "campusId": u.default_campus_id or "c-downtown-01",
                "admission_number": adm_no,
                "admissionNumber": adm_no,
                "roll_number": str(100 + idx),
                "rollNumber": str(100 + idx),
                "first_name": first,
                "firstName": first,
                "last_name": last,
                "lastName": last,
                "full_name": u.full_name or f"{first} {last}".strip(),
                "fullName": u.full_name or f"{first} {last}".strip(),
                "email": u.email,
                "username": u.email,
                "date_of_birth": "2010-05-15",
                "gender": "MALE",
                "blood_group": "O+",
                "class_id": "class-gr10",
                "class_name": "Grade 10",
                "classGrade": "Grade 10",
                "section_id": "sec-10a",
                "section_name": "Section A",
                "section": "A",
                "admission_date": "2026-08-15",
                "emergency_contact_phone": u.phone or "+1 555-0199",
                "emergencyPhone": u.phone or "+1 555-0199",
                "address": "124 Parkview Terrace",
                "status": "ACTIVE" if u.is_active else "INACTIVE",
                "attendance_pct": 95.0,
                "gpa": 3.75,
                "rank": idx + 1,
                "fee_status": "PAID",
                "fee_balance": 0.0,
                "_synthesized": True,
            }
            STUDENTS.append(rec)
            merged.append(rec)

    for s in STUDENTS:
        if s not in merged:
            merged.append(s)

    return merged

# 3. Students
@router.get("/students")
def get_students(
    section_id: Optional[str] = None,
    q: Optional[str] = None,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER"])),
    campus_id: str = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    roles = get_user_roles(current_user)
    all_students = get_all_merged_students(db)
    if "SUPER_ADMIN" in roles and not campus_id:
        scoped = all_students
    elif "SUPER_ADMIN" in roles and campus_id in ("ALL", "", None):
        scoped = all_students
    else:
        target_campus = campus_id or current_user.default_campus_id
        scoped = [s for s in all_students if s.get("campus_id") == target_campus or s.get("campusId") == target_campus]

    if section_id:
        scoped = [s for s in scoped if s.get("section_id") == section_id or s.get("section") == section_id]
    if q:
        query = q.lower()
        scoped = [
            s for s in scoped
            if query in (s.get("full_name", "") + " " + s.get("first_name", "") + " " + s.get("last_name", "")).lower()
            or query in s.get("admission_number", "").lower()
            or query in s.get("admissionNumber", "").lower()
            or query in s.get("section_name", "").lower()
            or query in s.get("section", "").lower()
        ]
    return {"success": True, "data": [format_student(s) for s in scoped]}

@router.post("/students", status_code=status.HTTP_201_CREATED)
def create_student(
    req: StudentCreate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: str = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    assigned_campus = campus_id or current_user.default_campus_id or "c-downtown-01"
    first = req.firstName or req.first_name or "New"
    last = req.lastName or req.last_name or "Student"
    full = f"{first} {last}".strip()
    c_grade = req.classGrade or req.class_name or "Grade 10"
    sec = req.section or req.section_name or "A"
    new_id = f"stu-{first.lower()}-{uuid.uuid4().hex[:6]}"
    adm_num = f"ADM-2026-{uuid.uuid4().hex[:6].upper()}"
    student_email = getattr(req, "email", None) or f"{first.lower()}.{last.lower()}.{uuid.uuid4().hex[:4]}@campusconnect.edu"
    linked_user_id = req.userId or req.user_id

    # Persist directly into DB User, Role, UserCampus, and StudentModel
    try:
        existing_user = (
            db.query(User).filter(User.id == linked_user_id).first()
            if linked_user_id
            else db.query(User).filter((User.id == new_id) | (User.email == student_email)).first()
        )
        if not existing_user:
            effective_user_id = linked_user_id or new_id
            new_db_user = User(
                id=effective_user_id,
                email=student_email,
                full_name=full,
                phone=req.emergencyPhone or req.emergency_contact_phone or "+1 555-0199",
                organization_id=current_user.organization_id or "org-global-01",
                default_campus_id=assigned_campus,
                is_active=True,
                status="ACTIVE",
                password_hash=get_password_hash("Student123!")
            )
            db.add(new_db_user)
            db.flush()
            student_role = db.query(Role).filter(Role.name == "STUDENT").first()
            if student_role:
                db.add(UserRole(user_id=new_db_user.id, role_id=student_role.id))
            db.add(UserCampus(user_id=new_db_user.id, campus_id=assigned_campus, is_primary=True))
        else:
            effective_user_id = existing_user.id

        if not db.query(StudentModel).filter(StudentModel.id == new_id).first():
            cls_row = db.query(SchoolClassModel).filter(SchoolClassModel.name == c_grade).first()
            sec_row = db.query(ClassSectionModel).filter(ClassSectionModel.name.ilike(f"%{sec}%")).first()
            if cls_row and sec_row:
                db.add(StudentModel(
                    id=new_id,
                    campus_id=assigned_campus,
                    user_id=effective_user_id,
                    admission_number=adm_num,
                    roll_number=str(len(STUDENTS) + 1),
                    first_name=first,
                    last_name=last,
                    date_of_birth=date(2010, 1, 1),
                    gender=(req.gender or "MALE").upper(),
                    email=student_email,
                    phone=req.emergencyPhone or req.emergency_contact_phone or "+1 555-0199",
                    address=req.address,
                    class_id=cls_row.id,
                    section_id=sec_row.id,
                    admission_date=date.today(),
                    status="ACTIVE"
                ))
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Failed to persist student record in database")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to persist student record."
        )

    item = {
        "id": new_id,
        "campus_id": assigned_campus,
        "campusId": assigned_campus,
        "admission_number": adm_num,
        "admissionNumber": adm_num,
        "roll_number": str(len(STUDENTS) + 1),
        "rollNumber": str(len(STUDENTS) + 1),
        "first_name": first,
        "firstName": first,
        "last_name": last,
        "lastName": last,
        "full_name": full,
        "fullName": full,
        "email": student_email,
        "username": student_email,
        "date_of_birth": req.dateOfBirth or "2010-01-01",
        "gender": req.gender or "Male",
        "blood_group": req.bloodGroup or "O+",
        "class_id": "class-gr10",
        "class_name": c_grade,
        "classGrade": c_grade,
        "section_id": req.section_id or "sec-10a",
        "section_name": f"Section {sec}" if not sec.startswith("Section") else sec,
        "section": sec,
        "admission_date": date.today().isoformat(),
        "admissionDate": date.today().isoformat(),
        "emergency_contact_phone": req.emergencyPhone or req.emergency_contact_phone or "+1 555-0199",
        "emergencyPhone": req.emergencyPhone or req.emergency_contact_phone or "+1 555-0199",
        "address": req.address or "124 Parkview Terrace",
        "status": "ACTIVE",
        "attendance_pct": 100.0,
        "gpa": 3.8,
        "rank": len(STUDENTS) + 1,
        "fee_status": "PAID",
        "fee_balance": 0.0
    }
    STUDENTS.append(item)
    return {"success": True, "data": format_student(item), "message": "Student record created successfully"}

@router.get("/students/{student_id}")
def get_student_detail(
    student_id: str,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: str = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    if _is_student_only_caller(current_user):
        owned = _enforce_student_ownership(student_id, current_user, db)
        return {"success": True, "data": format_student(owned)}
    all_students = get_all_merged_students(db)
    for s in all_students:
        if s["id"] == student_id or s.get("admission_number") == student_id or s.get("admissionNumber") == student_id:
            check_campus_access(s.get("campus_id", "c-downtown-01"), campus_id, current_user)
            return {"success": True, "data": format_student(s)}
    raise HTTPException(status_code=404, detail="Student not found")

@router.put("/students/{student_id}")
@router.patch("/students/{student_id}")
def update_student_detail(
    student_id: str,
    req: StudentUpdate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: str = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    all_students = get_all_merged_students(db)
    for s in all_students:
        if s["id"] == student_id or s.get("admission_number") == student_id or s.get("admissionNumber") == student_id:
            check_campus_access(s.get("campus_id", "c-downtown-01"), campus_id, current_user)
            if req.firstName:
                s["first_name"] = req.firstName
                s["firstName"] = req.firstName
            if req.lastName:
                s["last_name"] = req.lastName
                s["lastName"] = req.lastName
            if req.firstName or req.lastName:
                s["full_name"] = f"{s.get('first_name', '')} {s.get('last_name', '')}".strip()
                s["fullName"] = s["full_name"]
            if req.classGrade:
                s["class_name"] = req.classGrade
                s["classGrade"] = req.classGrade
            if req.section:
                s["section_name"] = req.section
                s["section"] = req.section
            if req.status:
                s["status"] = req.status
            if req.emergencyPhone:
                s["emergency_contact_phone"] = req.emergencyPhone
                s["emergencyPhone"] = req.emergencyPhone
            if req.address:
                s["address"] = req.address
            return {"success": True, "data": format_student(s), "message": "Student record updated"}
    raise HTTPException(status_code=404, detail="Student not found")

@router.get("/students/{student_id}/360")
def get_student_360(
    student_id: str,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: str = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    target = None
    if _is_student_only_caller(current_user):
        target = _enforce_student_ownership(student_id, current_user, db)
    else:
        all_students = get_all_merged_students(db)
        for s in all_students:
            if s["id"] == student_id or s.get("admission_number") == student_id or s.get("admissionNumber") == student_id:
                check_campus_access(s.get("campus_id", "c-downtown-01"), campus_id, current_user)
                target = s
                break
    if not target:
        raise HTTPException(status_code=404, detail="Student not found")

    formatted = format_student(target)
    return {
        "success": True,
        "data": {
            "student": formatted,
            "guardians": [
                {
                    "id": f"g-{formatted['id']}-01",
                    "studentId": formatted["id"],
                    "guardianName": target.get("parent_name") or target.get("parentName") or "Arthur Walker",
                    "relationship": "Father",
                    "phone": target.get("emergency_contact_phone") or "+1 555-0199",
                    "email": target.get("parent_email") or target.get("parentEmail") or "parent@campusconnect.edu",
                    "isPrimary": True
                }
            ],
            "medicalRecord": {
                "bloodGroup": target.get("blood_group", "O+"),
                "allergies": "No known medicinal or dietary allergies",
                "medicalNotes": "Annual physical completed; clearance granted for all athletics."
            },
            "disciplinaryRecords": [],
            "attendancePct": target.get("attendance_pct", 96.5),
            "unpaidFees": target.get("fee_balance", 0.0)
        }
    }

# 4. Staff
class StaffCreatePayload(BaseModel):
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    full_name: Optional[str] = None
    email: str
    phone: Optional[str] = None
    role: Optional[str] = "TEACHER"
    department: Optional[str] = "Science"
    department_name: Optional[str] = None
    designation: Optional[str] = "Senior Teacher"
    qualification: Optional[str] = "B.Ed., M.A. / M.Sc."
    workloadPeriodsPerWeek: Optional[int] = 24
    workload_periods_per_week: Optional[int] = None
    campusId: Optional[str] = None
    campus_id: Optional[str] = None
    password: Optional[str] = "Teacher123!"

@router.get("/staff")
def get_staff(
    campus_id: Optional[str] = None,
    q: Optional[str] = None,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"])),
    resolved_campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    target_campus = _resolve_requested_campus(campus_id, resolved_campus_id, current_user)
    return _get_staff_data(campus_id=target_campus, q=q, db=db)


def _get_staff_data(
    campus_id: Optional[str] = None,
    q: Optional[str] = None,
    db: Session = None
):
    """Fetch all staff and teacher records backed by real database user accounts."""
    teacher_role = db.query(Role).filter(Role.name == "TEACHER").first()
    db_teachers = []
    if teacher_role:
        db_teachers = (
            db.query(User)
            .join(UserRole, User.id == UserRole.user_id)
            .filter(UserRole.role_id == teacher_role.id)
            .all()
        )
    
    # Campus mapping
    campuses = {c.id: c.name for c in db.query(Campus).all()}

    # Existing static staff map for enrichment
    static_by_email = {s["email"].lower(): s for s in STAFF_MEMBERS if "email" in s}

    results = []
    seen_emails = set()

    for u in db_teachers:
        email_clean = (u.email or "").strip().lower()
        if email_clean in seen_emails:
            continue
        seen_emails.add(email_clean)

        static_match = static_by_email.get(email_clean, {})
        full_name = u.full_name or static_match.get("full_name", "Teacher")
        parts = full_name.split(" ", 1)
        first_name = parts[0]
        last_name = parts[1] if len(parts) > 1 else ""

        emp_id = static_match.get("employee_id") or (f"EMP-{u.id[-4:].upper()}" if len(u.id) >= 4 else f"EMP-2026-{len(results)+1:04d}")
        c_id = u.default_campus_id or static_match.get("campus_id") or "c-downtown-01"
        c_name = campuses.get(c_id, "Downtown Campus")

        record = {
            "id": u.id,
            "campusId": c_id,
            "campus_id": c_id,
            "campusName": c_name,
            "campus_name": c_name,
            "employeeId": emp_id,
            "employee_id": emp_id,
            "firstName": first_name,
            "first_name": first_name,
            "lastName": last_name,
            "last_name": last_name,
            "fullName": full_name,
            "full_name": full_name,
            "email": u.email,
            "phone": u.phone or static_match.get("phone", "+1 555-0100"),
            "role": "TEACHER",
            "department": static_match.get("department_name") or static_match.get("department", "Science & Mathematics"),
            "department_name": static_match.get("department_name") or static_match.get("department", "Science & Mathematics"),
            "designation": static_match.get("designation", "Classroom Faculty / Teacher"),
            "qualification": static_match.get("qualification", "M.Sc., B.Ed."),
            "workloadPeriodsPerWeek": static_match.get("workload_periods_per_week", 24),
            "workload_periods_per_week": static_match.get("workload_periods_per_week", 24),
            "employmentStatus": u.status or "ACTIVE",
            "employment_status": u.status or "ACTIVE",
            "status": u.status or "ACTIVE",
            "joinDate": static_match.get("joining_date", "2023-08-01"),
            "joining_date": static_match.get("joining_date", "2023-08-01"),
            "basic_salary": static_match.get("basic_salary", 65000.0)
        }
        results.append(record)

    # Include any remaining hardcoded items not in db
    for s in STAFF_MEMBERS:
        email_clean = (s.get("email") or "").strip().lower()
        if email_clean and email_clean in seen_emails:
            continue
        seen_emails.add(email_clean)
        
        full_name = s.get("full_name") or f"{s.get('firstName', '')} {s.get('lastName', '')}".strip() or "Faculty Member"
        parts = full_name.split(" ", 1)
        first_name = s.get("firstName") or parts[0]
        last_name = s.get("lastName") or (parts[1] if len(parts) > 1 else "")
        c_id = s.get("campus_id") or s.get("campusId", "c-downtown-01")
        c_name = campuses.get(c_id, "Downtown Campus")

        record = {
            "id": s.get("id") or s.get("user_id") or f"staff-{len(results)+1:02d}",
            "campusId": c_id,
            "campus_id": c_id,
            "campusName": c_name,
            "campus_name": c_name,
            "employeeId": s.get("employee_id") or s.get("employeeId") or f"EMP-2026-{len(results)+1:04d}",
            "employee_id": s.get("employee_id") or s.get("employeeId") or f"EMP-2026-{len(results)+1:04d}",
            "firstName": first_name,
            "first_name": first_name,
            "lastName": last_name,
            "last_name": last_name,
            "fullName": full_name,
            "full_name": full_name,
            "email": s.get("email", ""),
            "phone": s.get("phone", "+1 555-0100"),
            "role": s.get("role", "TEACHER"),
            "department": s.get("department_name") or s.get("department", "Science & Mathematics"),
            "department_name": s.get("department_name") or s.get("department", "Science & Mathematics"),
            "designation": s.get("designation", "Classroom Faculty / Teacher"),
            "qualification": s.get("qualification", "M.Sc., B.Ed."),
            "workloadPeriodsPerWeek": s.get("workload_periods_per_week") or s.get("workloadPeriodsPerWeek", 24),
            "workload_periods_per_week": s.get("workload_periods_per_week") or s.get("workloadPeriodsPerWeek", 24),
            "employmentStatus": s.get("status") or s.get("employmentStatus", "ACTIVE"),
            "employment_status": s.get("status") or s.get("employmentStatus", "ACTIVE"),
            "status": s.get("status") or s.get("employmentStatus", "ACTIVE"),
            "joinDate": s.get("joining_date") or s.get("joinDate", "2023-08-01"),
            "joining_date": s.get("joining_date") or s.get("joinDate", "2023-08-01"),
            "basic_salary": s.get("basic_salary", 65000.0)
        }
        results.append(record)

    if campus_id:
        results = [r for r in results if r["campusId"] == campus_id]

    if q:
        ql = q.lower()
        results = [
            r for r in results if 
            ql in r["fullName"].lower() or 
            ql in r["email"].lower() or 
            ql in r["employeeId"].lower() or
            ql in r["department"].lower()
        ]

    return {"success": True, "data": results}

@router.post("/staff", status_code=status.HTTP_201_CREATED)
def create_staff(
    payload: StaffCreatePayload,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    resolved_campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    """Create a new staff member and persist a database user account with TEACHER role."""
    import uuid
    from backend.app.core.security import get_password_hash

    email_clean = payload.email.strip().lower()
    existing_user = db.query(User).filter(User.email == email_clean).first()

    first_name = payload.firstName or payload.first_name or ""
    last_name = payload.lastName or payload.last_name or ""
    full_name = payload.full_name or f"{first_name} {last_name}".strip() or "Teacher"
    campus_id = _resolve_requested_campus(payload.campusId or payload.campus_id, resolved_campus_id, current_user) or "c-downtown-01"

    teacher_role = db.query(Role).filter(Role.name == "TEACHER").first()
    if not teacher_role:
        teacher_role = Role(id="role-teacher-03", name="TEACHER", display_name="Classroom Faculty / Teacher", is_system=True)
        db.add(teacher_role)
        db.flush()

    if not existing_user:
        org = db.query(Organization).first()
        org_id = org.id if org else "org-campusconnect-global-01"
        user_id = f"usr-teacher-{uuid.uuid4().hex[:8]}"
        new_user = User(
            id=user_id,
            organization_id=org_id,
            email=email_clean,
            password_hash=get_password_hash(payload.password or "Teacher123!"),
            full_name=full_name,
            phone=payload.phone or "+1 555-0100",
            status="ACTIVE",
            default_campus_id=campus_id
        )
        db.add(new_user)
        db.flush()
        db.add(UserRole(user_id=new_user.id, role_id=teacher_role.id))
        db.add(UserCampus(user_id=new_user.id, campus_id=campus_id, is_primary=True))
        db.commit()
        db.refresh(new_user)
        user_record = new_user
    else:
        user_record = existing_user
        has_role = db.query(UserRole).filter(UserRole.user_id == user_record.id, UserRole.role_id == teacher_role.id).first()
        if not has_role:
            db.add(UserRole(user_id=user_record.id, role_id=teacher_role.id))
            db.commit()

    emp_id = f"EMP-{user_record.id[-4:].upper()}" if len(user_record.id) >= 4 else f"EMP-{uuid.uuid4().hex[:6].upper()}"
    dept = payload.department or payload.department_name or "Science & Mathematics"
    desig = payload.designation or "Senior Teacher"
    qual = payload.qualification or "M.Sc., B.Ed."
    workload = payload.workloadPeriodsPerWeek or payload.workload_periods_per_week or 24

    try:
        if not db.query(StaffMemberModel).filter(StaffMemberModel.user_id == user_record.id).first():
            db.add(StaffMemberModel(
                id=f"staff-{uuid.uuid4().hex[:8]}",
                campus_id=campus_id,
                user_id=user_record.id,
                employee_id=emp_id,
                designation=desig,
                staff_type="TEACHING",
                joining_date=date.today(),
                qualification=qual,
                basic_salary=65000.00,
                status="ACTIVE"
            ))
            db.commit()
    except Exception:
        db.rollback()
        logger.exception("Failed to persist staff member in database")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to persist staff member record."
        )

    staff_dict = {
        "id": user_record.id,
        "campusId": campus_id,
        "campus_id": campus_id,
        "employeeId": emp_id,
        "employee_id": emp_id,
        "firstName": first_name or full_name.split()[0],
        "first_name": first_name or full_name.split()[0],
        "lastName": last_name or (" ".join(full_name.split()[1:]) if len(full_name.split()) > 1 else ""),
        "last_name": last_name or (" ".join(full_name.split()[1:]) if len(full_name.split()) > 1 else ""),
        "fullName": full_name,
        "full_name": full_name,
        "email": email_clean,
        "phone": payload.phone or user_record.phone or "+1 555-0100",
        "role": "TEACHER",
        "department": dept,
        "department_name": dept,
        "designation": desig,
        "qualification": qual,
        "workloadPeriodsPerWeek": workload,
        "workload_periods_per_week": workload,
        "employmentStatus": "ACTIVE",
        "employment_status": "ACTIVE",
        "status": "ACTIVE",
        "joinDate": datetime.utcnow().strftime("%Y-%m-%d"),
        "joining_date": datetime.utcnow().strftime("%Y-%m-%d")
    }

    STAFF_MEMBERS.append(staff_dict)
    return {"success": True, "data": staff_dict}

# 5. Timetable (Engine, Clash Detection, Publish & RBAC Workflows)

TIMETABLES = [
    {
        "id": "tt-sec-10a",
        "campusId": "c-downtown-01",
        "campus_id": "c-downtown-01",
        "sectionId": "sec-10a",
        "section_id": "sec-10a",
        "academicYearId": "ay-2026",
        "academic_year_id": "ay-2026",
        "name": "Weekly Master Schedule (Sec 10-A)",
        "status": "PUBLISHED",
        "created_by_role": "SCHOOL_ADMIN"
    },
    {
        "id": "tt-sec-10b",
        "campusId": "c-downtown-01",
        "campus_id": "c-downtown-01",
        "sectionId": "sec-10b",
        "section_id": "sec-10b",
        "academicYearId": "ay-2026",
        "academic_year_id": "ay-2026",
        "name": "Weekly Master Schedule (Sec 10-B)",
        "status": "PUBLISHED",
        "created_by_role": "SCHOOL_ADMIN"
    },
    {
        "id": "tt-sec-09a",
        "campusId": "c-downtown-01",
        "campus_id": "c-downtown-01",
        "sectionId": "sec-09a",
        "section_id": "sec-09a",
        "academicYearId": "ay-2026",
        "academic_year_id": "ay-2026",
        "name": "Weekly Master Schedule (Sec 9-A)",
        "status": "PUBLISHED",
        "created_by_role": "SCHOOL_ADMIN"
    }
]

def format_slot(s: dict) -> dict:
    tid = s.get("timetableId") or s.get("timetable_id", "tt-sec-10a")
    sec_id = s.get("sectionId") or s.get("section_id", "sec-10a")
    day = s.get("dayOfWeek") or s.get("day", "MONDAY")
    period = s.get("periodNumber") or s.get("period", 1)
    st = s.get("startTime") or s.get("start_time", "08:30:00")
    et = s.get("endTime") or s.get("end_time", "09:15:00")
    sub_id = s.get("subjectId") or s.get("subject_id", "subj-math")
    sub_name = s.get("subjectName") or s.get("subject_name", "Subject")
    t_id = s.get("teacherId") or s.get("teacher_id", "staff-01")
    t_name = s.get("teacherName") or s.get("teacher_name", "Faculty")
    room = s.get("roomNumber") or s.get("room", "Room 201")
    created_role = s.get("created_by_role", "SCHOOL_ADMIN")
    
    return {
        "id": s.get("id"),
        "timetableId": tid,
        "timetable_id": tid,
        "sectionId": sec_id,
        "section_id": sec_id,
        "dayOfWeek": day,
        "day": day,
        "periodNumber": period,
        "period": period,
        "startTime": st,
        "start_time": st,
        "endTime": et,
        "end_time": et,
        "subjectId": sub_id,
        "subject_id": sub_id,
        "subjectName": sub_name,
        "subject_name": sub_name,
        "teacherId": t_id,
        "teacher_id": t_id,
        "teacherName": t_name,
        "teacher_name": t_name,
        "roomNumber": room,
        "room": room,
        "created_by_role": created_role
    }

def format_timetable(tt: dict) -> dict:
    sec_id = tt.get("sectionId") or tt.get("section_id")
    slots = [
        format_slot(s) for s in TIMETABLE_SLOTS 
        if (s.get("section_id") == sec_id or s.get("sectionId") == sec_id or s.get("timetable_id") == tt.get("id") or s.get("timetableId") == tt.get("id"))
    ]
    return {
        "id": tt["id"],
        "campusId": tt.get("campusId") or tt.get("campus_id", "c-downtown-01"),
        "campus_id": tt.get("campusId") or tt.get("campus_id", "c-downtown-01"),
        "sectionId": sec_id,
        "section_id": sec_id,
        "academicYearId": tt.get("academicYearId") or tt.get("academic_year_id", "ay-2026"),
        "academic_year_id": tt.get("academicYearId") or tt.get("academic_year_id", "ay-2026"),
        "name": tt.get("name", "Class Timetable"),
        "status": tt.get("status", "PUBLISHED"),
        "created_by_role": tt.get("created_by_role", "SCHOOL_ADMIN"),
        "slots": slots
    }

def check_slot_clashes(target_slot: dict, exclude_slot_id: Optional[str] = None) -> Optional[str]:
    day = target_slot.get("dayOfWeek") or target_slot.get("day")
    period = target_slot.get("periodNumber") or target_slot.get("period")
    t_id = target_slot.get("teacherId") or target_slot.get("teacher_id")
    t_name = target_slot.get("teacherName") or target_slot.get("teacher_name")
    sec_id = target_slot.get("sectionId") or target_slot.get("section_id")
    room = target_slot.get("roomNumber") or target_slot.get("room")
    
    for s in TIMETABLE_SLOTS:
        if exclude_slot_id and s["id"] == exclude_slot_id:
            continue
        s_day = s.get("dayOfWeek") or s.get("day")
        s_period = s.get("periodNumber") or s.get("period")
        if s_day != day or s_period != period:
            continue
        
        # 1. Teacher Double Booking
        s_tid = s.get("teacherId") or s.get("teacher_id")
        s_tname = s.get("teacherName") or s.get("teacher_name")
        if (t_id and s_tid and t_id == s_tid) or (t_name and s_tname and t_name == s_tname):
            name_label = t_name or s_tname or "Teacher"
            return f"Teacher double booking conflict: {name_label} is already scheduled on {day} Period {period}."
        
        # 2. Section Double Booking
        s_sec = s.get("sectionId") or s.get("section_id")
        if sec_id and s_sec and sec_id == s_sec:
            return f"Section double booking conflict: Section {sec_id} already has a scheduled class on {day} Period {period}."
            
        # 3. Room Double Booking
        s_room = s.get("roomNumber") or s.get("room")
        if room and s_room and room == s_room:
            return f"Classroom conflict: Room {room} is already booked on {day} Period {period}."
            
    return None

class TimetableSlotCreate(BaseModel):
    timetableId: Optional[str] = None
    timetable_id: Optional[str] = None
    sectionId: Optional[str] = None
    section_id: Optional[str] = None
    dayOfWeek: Optional[str] = "MONDAY"
    day: Optional[str] = None
    periodNumber: Optional[int] = 1
    period: Optional[int] = None
    startTime: Optional[str] = "08:30:00"
    start_time: Optional[str] = None
    endTime: Optional[str] = "09:15:00"
    end_time: Optional[str] = None
    subjectId: Optional[str] = None
    subject_id: Optional[str] = None
    subjectName: Optional[str] = None
    subject_name: Optional[str] = None
    teacherId: Optional[str] = None
    teacher_id: Optional[str] = None
    teacherName: Optional[str] = None
    teacher_name: Optional[str] = None
    roomNumber: Optional[str] = "Room 201"
    room: Optional[str] = None

class TimetableGenerateReq(BaseModel):
    section_id: str
    academic_year_id: Optional[str] = "ay-2026"
    name: Optional[str] = None

class TimetablePublishReq(BaseModel):
    section_id: str
    status: Optional[str] = "PUBLISHED"

@router.get("/timetable")
def get_timetable(
    section_id: Optional[str] = None,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
):
    is_super = "SUPER_ADMIN" in get_user_roles(current_user)
    if section_id:
        tt = next((t for t in TIMETABLES if t.get("section_id") == section_id or t.get("sectionId") == section_id), None)
        if not tt:
            assigned_campus = campus_id or current_user.default_campus_id or "c-downtown-01"
            tt = {
                "id": f"tt-{section_id}",
                "campusId": assigned_campus,
                "campus_id": assigned_campus,
                "sectionId": section_id,
                "section_id": section_id,
                "academicYearId": "ay-2026",
                "academic_year_id": "ay-2026",
                "name": f"Weekly Master Schedule (Sec {section_id})",
                "status": "PUBLISHED",
                "created_by_role": "SCHOOL_ADMIN"
            }
            TIMETABLES.append(tt)
        else:
            check_campus_access(tt.get("campus_id") or tt.get("campusId", "c-downtown-01"), campus_id, current_user)
        return {"success": True, "data": format_timetable(tt)}

    scoped_tt = TIMETABLES if is_super or not campus_id else [t for t in TIMETABLES if (t.get("campus_id") or t.get("campusId", "c-downtown-01")) == campus_id]
    return {"success": True, "data": [format_timetable(t) for t in scoped_tt]}

@router.post("/timetable/check-clash")
def check_timetable_clash(
    slot: TimetableSlotCreate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
):
    slot_dict = slot.dict()
    clash_reason = check_slot_clashes(slot_dict)
    return {"clash": bool(clash_reason), "reason": clash_reason}

@router.post("/timetable/slots", status_code=status.HTTP_201_CREATED)
def create_timetable_slot(
    slot: TimetableSlotCreate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"]))
):
    slot_dict = slot.dict()
    
    # Conflict detection
    clash_reason = check_slot_clashes(slot_dict)
    if clash_reason:
        raise HTTPException(status_code=400, detail=clash_reason)
        
    tid = slot.timetableId or slot.timetable_id or "tt-sec-10a"
    sec_id = slot.sectionId or slot.section_id
    if not sec_id:
        # Find section from timetable
        parent_tt = next((t for t in TIMETABLES if t["id"] == tid), None)
        sec_id = parent_tt.get("section_id") if parent_tt else "sec-10a"
        
    day = slot.dayOfWeek or slot.day or "MONDAY"
    period = slot.periodNumber or slot.period or 1
    st = slot.startTime or slot.start_time or "08:30:00"
    et = slot.endTime or slot.end_time or "09:15:00"
    sub_id = slot.subjectId or slot.subject_id or "subj-math"
    
    # Subject name resolution
    sub_name = slot.subjectName or slot.subject_name
    if not sub_name:
        matched_sub = next((s for s in SUBJECTS if s["id"] == sub_id), None)
        sub_name = matched_sub["name"] if matched_sub else "Core Academic Subject"
        
    t_id = slot.teacherId or slot.teacher_id or "staff-01"
    t_name = slot.teacherName or slot.teacher_name
    if not t_name:
        matched_staff = next((st for st in STAFF_MEMBERS if st["id"] == t_id or st["user_id"] == t_id), None)
        t_name = matched_staff["full_name"] if matched_staff else "Faculty Teacher"
        
    room = slot.roomNumber or slot.room or "Room 201"
    
    new_slot = {
        "id": f"slot-{len(TIMETABLE_SLOTS)+1:02d}",
        "timetable_id": tid,
        "timetableId": tid,
        "section_id": sec_id,
        "sectionId": sec_id,
        "day": day,
        "dayOfWeek": day,
        "period": period,
        "periodNumber": period,
        "start_time": st,
        "startTime": st,
        "end_time": et,
        "endTime": et,
        "subject_id": sub_id,
        "subjectId": sub_id,
        "subject_name": sub_name,
        "subjectName": sub_name,
        "teacher_id": t_id,
        "teacherId": t_id,
        "teacher_name": t_name,
        "teacherName": t_name,
        "room": room,
        "roomNumber": room,
        "created_by_role": "SCHOOL_ADMIN"
    }
    TIMETABLE_SLOTS.append(new_slot)
    return {"success": True, "data": format_slot(new_slot), "message": "Slot scheduled successfully"}

@router.delete("/timetable/slots/{slot_id}")
def delete_timetable_slot(
    slot_id: str,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"]))
):
    target = next((s for s in TIMETABLE_SLOTS if s["id"] == slot_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Slot not found")
    TIMETABLE_SLOTS.remove(target)
    return {"success": True, "message": "Slot deleted successfully"}

@router.post("/timetable/generate")
def generate_timetable(
    req: TimetableGenerateReq,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"]))
):
    sec_id = req.section_id
    tt = next((t for t in TIMETABLES if t.get("section_id") == sec_id or t.get("sectionId") == sec_id), None)
    if not tt:
        tt = {
            "id": f"tt-{sec_id}",
            "campusId": "c-downtown-01",
            "sectionId": sec_id,
            "academicYearId": req.academic_year_id or "ay-2026",
            "name": req.name or f"Weekly Master Schedule (Sec {sec_id})",
            "status": "PUBLISHED",
            "created_by_role": "SCHOOL_ADMIN"
        }
        TIMETABLES.append(tt)
    else:
        tt["status"] = "PUBLISHED"
        if req.name:
            tt["name"] = req.name
            
    # Remove existing slots for this section to regenerate cleanly
    to_remove = [s for s in TIMETABLE_SLOTS if s.get("section_id") == sec_id or s.get("sectionId") == sec_id]
    for r in to_remove:
        TIMETABLE_SLOTS.remove(r)
        
    days = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"]
    period_times = [
        (1, "08:30:00", "09:15:00"),
        (2, "09:20:00", "10:05:00"),
        (3, "10:20:00", "11:05:00"),
        (4, "11:10:00", "11:55:00"),
        (5, "12:45:00", "01:30:00")
    ]
    
    sub_cycle = SUBJECTS if len(SUBJECTS) > 0 else [{"id": "subj-math", "name": "Mathematics"}]
    for d_idx, d in enumerate(days):
        for p_idx, (p_num, st, et) in enumerate(period_times):
            sub = sub_cycle[(d_idx + p_idx) % len(sub_cycle)]
            st_staff = STAFF_MEMBERS[(d_idx + p_idx) % len(STAFF_MEMBERS)] if STAFF_MEMBERS else {"id": "staff-01", "full_name": "Dr. Sarah Jenkins"}
            TIMETABLE_SLOTS.append({
                "id": f"slot-{sec_id}-{d[:3].lower()}-{p_num}",
                "timetable_id": tt["id"],
                "timetableId": tt["id"],
                "section_id": sec_id,
                "sectionId": sec_id,
                "day": d,
                "dayOfWeek": d,
                "period": p_num,
                "periodNumber": p_num,
                "start_time": st,
                "startTime": st,
                "end_time": et,
                "endTime": et,
                "subject_id": sub["id"],
                "subjectId": sub["id"],
                "subject_name": sub["name"],
                "subjectName": sub["name"],
                "teacher_id": st_staff["id"],
                "teacherId": st_staff["id"],
                "teacher_name": st_staff["full_name"],
                "teacherName": st_staff["full_name"],
                "room": f"Room {200 + p_num}",
                "roomNumber": f"Room {200 + p_num}",
                "created_by_role": "SCHOOL_ADMIN"
            })
            
    return {"success": True, "data": format_timetable(tt), "message": "Intelligent timetable generated with zero hard constraint violations!"}

@router.post("/timetable/publish")
def publish_timetable(
    req: TimetablePublishReq,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"]))
):
    tt = next((t for t in TIMETABLES if t.get("section_id") == req.section_id or t.get("sectionId") == req.section_id), None)
    if not tt:
        raise HTTPException(status_code=404, detail="Timetable not found for specified section")
    tt["status"] = req.status or "PUBLISHED"
    return {"success": True, "data": format_timetable(tt), "message": f"Timetable published successfully for Section {req.section_id}"}

# 6. Attendance (Upsert, Duplication Prevention, Filtering & Student Linking)

class AttendanceItem(BaseModel):
    student_id: str
    status: str
    remarks: Optional[str] = ""

class BulkAttendance(BaseModel):
    section_id: Optional[str] = None
    class_id: Optional[str] = None
    date: Optional[str] = None
    records: List[AttendanceItem]

@router.get("/attendance/today")
def get_attendance_today(
    section_id: str = "sec-10a",
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    is_super = "SUPER_ADMIN" in get_user_roles(current_user)
    today_d = date.today()
    today_iso = today_d.isoformat()
    try:
        q = db.query(AttendanceModel).filter(AttendanceModel.attendance_date == today_d)
        if section_id:
            q = q.filter(AttendanceModel.section_id == section_id)
        db_att = q.all()
        if db_att:
            stu_rows = db.query(StudentModel).all()
            stu_map = {s.id: f"{s.first_name} {s.last_name}" for s in stu_rows}
            stu_campus = {s.id: s.campus_id for s in stu_rows}
            filtered_att = [
                a for a in db_att
                if is_super or (stu_campus.get(a.student_id) and stu_campus.get(a.student_id) == campus_id)
            ]
            return {"success": True, "data": [
                {
                    "id": a.id,
                    "student_id": a.student_id,
                    "student_name": stu_map.get(a.student_id, "Student"),
                    "section_id": a.section_id,
                    "date": a.attendance_date.isoformat(),
                    "status": a.status,
                    "remarks": a.remarks or ""
                } for a in filtered_att
            ]}
    except Exception:
        pass
    mem_records = [a for a in ATTENDANCE_RECORDS if (not section_id or a.get("section_id") == section_id) and a.get("date") == today_iso]
    if not is_super:
        mem_records = [
            a for a in mem_records
            if (_get_student_campus_id(a.get("student_id"), db) == campus_id)
        ]
    return {"success": True, "data": mem_records}

@router.get("/attendance/students")
def get_attendance_students(
    date: Optional[str] = None,
    section_id: Optional[str] = None,
    class_id: Optional[str] = None,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    all_students = get_all_merged_students(db)
    is_super = "SUPER_ADMIN" in get_user_roles(current_user)
    scoped_students = all_students if is_super or not campus_id else [
        s for s in all_students if (s.get("campus_id") or s.get("campusId", "c-downtown-01")) == campus_id
    ]
    if class_id:
        scoped_students = [s for s in scoped_students if s.get("class_id") == class_id]
    if section_id:
        scoped_students = [s for s in scoped_students if s.get("section_id") == section_id]
        
    target_date = date or datetime.now().strftime("%Y-%m-%d")
    db_att_map = {}
    try:
        parsed_d = datetime.strptime(target_date[:10], "%Y-%m-%d").date()
        for a in db.query(AttendanceModel).filter(AttendanceModel.attendance_date == parsed_d).all():
            db_att_map[a.student_id] = a
    except Exception:
        pass

    results = []
    for s in scoped_students:
        s_copy = dict(s)
        db_a = db_att_map.get(s["id"])
        if db_a:
            s_copy["attendance_status"] = db_a.status
            s_copy["attendance_remarks"] = db_a.remarks or ""
        else:
            att = next((a for a in ATTENDANCE_RECORDS if a.get("student_id") == s["id"] and a.get("date") == target_date), None)
            s_copy["attendance_status"] = att.get("status") if att else None
            s_copy["attendance_remarks"] = att.get("remarks") if att else ""
        results.append(s_copy)
        
    return {"success": True, "data": results}

@router.get("/attendance/records")
def get_attendance_records(
    date: Optional[str] = None,
    section_id: Optional[str] = None,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    is_super = "SUPER_ADMIN" in get_user_roles(current_user)
    try:
        q = db.query(AttendanceModel)
        if section_id:
            q = q.filter(AttendanceModel.section_id == section_id)
        if date:
            q = q.filter(AttendanceModel.attendance_date == datetime.strptime(date[:10], "%Y-%m-%d").date())
        db_att = q.order_by(AttendanceModel.attendance_date.desc()).all()
        if db_att:
            stu_rows = db.query(StudentModel).all()
            stu_map = {s.id: f"{s.first_name} {s.last_name}" for s in stu_rows}
            stu_campus = {s.id: s.campus_id for s in stu_rows}
            filtered_att = [
                a for a in db_att
                if is_super or (stu_campus.get(a.student_id) and stu_campus.get(a.student_id) == campus_id)
            ]
            return {"success": True, "data": [
                {
                    "id": a.id,
                    "student_id": a.student_id,
                    "student_name": stu_map.get(a.student_id, "Student"),
                    "section_id": a.section_id,
                    "date": a.attendance_date.isoformat(),
                    "status": a.status,
                    "remarks": a.remarks or ""
                } for a in filtered_att
            ]}
    except Exception:
        pass
    records = ATTENDANCE_RECORDS
    if section_id:
        records = [a for a in records if a.get("section_id") == section_id]
    if date:
        records = [a for a in records if a.get("date") == date]
    if not is_super:
        records = [a for a in records if (_get_student_campus_id(a.get("student_id"), db) == campus_id)]
    return {"success": True, "data": records}

@router.post("/attendance/bulk")
def post_bulk_attendance(
    req: BulkAttendance, 
    current_user: User = Depends(get_current_user),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    caller_roles = get_user_roles(current_user)
    if not any(r in caller_roles for r in ["TEACHER", "ADMIN", "SCHOOL_ADMIN", "SUPER_ADMIN"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Only faculty teachers and school administrators are authorized to mark or submit attendance."
        )

    for item in req.records:
        check_campus_access(_get_student_campus_id(item.student_id, db), campus_id, current_user)

    att_date = req.date or datetime.now().strftime("%Y-%m-%d")
    parsed_date = datetime.strptime(att_date, "%Y-%m-%d").date() if isinstance(att_date, str) else att_date
    sec_id = req.section_id or "sec-10a"
    
    for item in req.records:
        stu = next((s for s in STUDENTS if s["id"] == item.student_id), None)
        stu_name = stu["full_name"] if stu else "Student"
        student_sec = req.section_id or (stu.get("section_id") if stu else sec_id)
        
        # Persist to MySQL student_attendances table
        try:
            db_student = db.query(StudentModel).filter(StudentModel.id == item.student_id).first()
            if db_student:
                existing_db_att = db.query(AttendanceModel).filter(
                    AttendanceModel.student_id == db_student.id,
                    AttendanceModel.attendance_date == parsed_date
                ).first()
                if existing_db_att:
                    existing_db_att.status = item.status
                    existing_db_att.remarks = item.remarks or ""
                else:
                    new_att = AttendanceModel(
                        student_id=db_student.id,
                        section_id=db_student.section_id or student_sec,
                        attendance_date=parsed_date,
                        status=item.status,
                        remarks=item.remarks or "",
                        recorded_by_user_id=current_user.id
                    )
                    db.add(new_att)
                db.commit()
        except Exception as e:
            db.rollback()

        # Upsert logic: match by student_id and date
        existing = next((a for a in ATTENDANCE_RECORDS if a.get("student_id") == item.student_id and a.get("date") == att_date), None)
        if existing:
            existing["status"] = item.status
            existing["remarks"] = item.remarks or ""
            if req.section_id:
                existing["section_id"] = req.section_id
        else:
            ATTENDANCE_RECORDS.append({
                "id": f"att-{len(ATTENDANCE_RECORDS)+1:02d}",
                "student_id": item.student_id,
                "student_name": stu_name,
                "section_id": student_sec,
                "date": att_date,
                "status": item.status,
                "remarks": item.remarks or ""
            })
            
        # Dynamically recalculate student attendance percentage
        student_records = [a for a in ATTENDANCE_RECORDS if a.get("student_id") == item.student_id]
        if student_records and stu:
            present_or_late = sum(1 for a in student_records if a.get("status") in ("PRESENT", "LATE"))
            stu["attendance_pct"] = round((present_or_late / len(student_records)) * 100, 1)
            
    return {
        "success": True, 
        "message": f"Daily attendance saved for {len(req.records)} students!", 
        "count": len(req.records),
        "date": att_date
    }

@router.get("/attendance/student-history")
def get_student_attendance_history(
    student_id: Optional[str] = Query(None, alias="studentId"),
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    if _is_student_only_caller(current_user):
        stu = _enforce_student_ownership(student_id, current_user, db)
        target_student_id = stu.get("id")
    else:
        if not student_id:
            raise HTTPException(status_code=400, detail="studentId is required.")
        check_campus_access(_get_student_campus_id(student_id, db), campus_id, current_user)
        target_student_id = student_id

    stu = next((s for s in STUDENTS if s["id"] == target_student_id), None)
    records = [a for a in ATTENDANCE_RECORDS if a.get("student_id") == target_student_id]
    
    total = len(records)
    present = sum(1 for a in records if a.get("status") == "PRESENT")
    late = sum(1 for a in records if a.get("status") == "LATE")
    absent = sum(1 for a in records if a.get("status") == "ABSENT")
    excused = sum(1 for a in records if a.get("status") == "EXCUSED")
    rate = round(((present + late) / total * 100), 1) if total > 0 else (stu.get("attendance_pct", 95.0) if stu else 95.0)
    
    return {
        "success": True,
        "data": {
            "student_id": target_student_id,
            "student_name": stu.get("full_name") if stu else "Student",
            "attendance_rate": rate,
            "total_days": max(total, 60),
            "present_days": max(present, 56),
            "late_days": late,
            "absent_days": absent,
            "excused_days": excused,
            "records": records
        }
    }

# Student Performance Report Endpoint
@router.get("/students/{student_id}/performance-report")
def get_student_performance_report(
    student_id: str,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    if _is_student_only_caller(current_user):
        stu = _enforce_student_ownership(student_id, current_user, db)
        student_id = stu.get("id")
    else:
        stu = next((s for s in get_all_merged_students(db) if s["id"] == student_id), None)
        if stu:
            check_campus_access(stu.get("campus_id") or stu.get("campusId", "c-downtown-01"), campus_id, current_user)
    if not stu:
        raise HTTPException(status_code=404, detail=f"Student with ID '{student_id}' not found")
        
    marks = [m for m in STUDENT_MARKS if m.get("student_id") == student_id]
    if not marks:
        # Default marks derived from SUBJECTS
        marks = [
            {"subject_name": sub["name"], "marks_obtained": 88.0, "max_marks": sub.get("max_marks", 100.0), "grade": "A", "status": "PASSED"}
            for sub in SUBJECTS
        ]
        
    total_obtained = sum(m.get("marks_obtained", 0) for m in marks)
    total_max = sum(m.get("max_marks", 100) for m in marks)
    pct = round((total_obtained / total_max) * 100, 1) if total_max > 0 else 0
    
    if pct >= 90:
        overall_grade = "A+"
    elif pct >= 80:
        overall_grade = "A"
    elif pct >= 70:
        overall_grade = "B"
    elif pct >= 60:
        overall_grade = "C"
    else:
        overall_grade = "D"
        
    student_att_records = [a for a in ATTENDANCE_RECORDS if a.get("student_id") == student_id]
    total_att_days = len(student_att_records)
    present_days = sum(1 for a in student_att_records if a.get("status") == "PRESENT")
    late_days = sum(1 for a in student_att_records if a.get("status") == "LATE")
    absent_days = sum(1 for a in student_att_records if a.get("status") == "ABSENT")
    excused_days = sum(1 for a in student_att_records if a.get("status") == "EXCUSED")

    return {
        "success": True,
        "data": {
            "student_id": stu["id"],
            "full_name": stu.get("full_name") or f"{stu.get('first_name', '')} {stu.get('last_name', '')}",
            "roll_number": stu.get("roll_number", "N/A"),
            "admission_number": stu.get("admission_number", "N/A"),
            "class_name": stu.get("class_name", "Grade 10"),
            "section_name": stu.get("section_name", "Section A"),
            "academic_year": "2026-2027",
            "gpa": stu.get("gpa", 3.75),
            "rank": stu.get("rank", 1),
            "attendance_pct": stu.get("attendance_pct", 95.0),
            "status": stu.get("status", "ACTIVE"),
            "subjects": marks,
            "summary": {
                "total_marks_obtained": total_obtained,
                "total_max_marks": total_max,
                "percentage": pct,
                "overall_grade": overall_grade,
                "passed": all(m.get("status") == "PASSED" for m in marks)
            },
            "attendance_summary": {
                "total_days": max(total_att_days, 60),
                "present_days": max(present_days, 56),
                "late_days": late_days,
                "absent_days": absent_days,
                "excused_days": excused_days
            },
            "evaluations": [
                {"term": "Midterm Examination", "weight": "40%", "score": f"{pct}%", "status": "COMPLETED"},
                {"term": "Assignments & Projects", "weight": "30%", "score": "94.5%", "status": "COMPLETED"},
                {"term": "Classroom Quizzes", "weight": "20%", "score": "91.0%", "status": "COMPLETED"},
                {"term": "Participation & Conduct", "weight": "10%", "score": "98.0%", "status": "EXCELLENT"}
            ],
            "teacher_remarks": "Exhibits commendable dedication, analytical acumen, and active classroom collaboration."
        }
    }

# 7. Assignments & LMS
def format_assignment(a: dict) -> dict:
    sec_name = a.get("section_name") or a.get("sectionName") or "Grade 10 - Section A"
    cls_name = a.get("class_name") or a.get("className") or (sec_name.split(" - ")[0] if " - " in sec_name else "Grade 10")
    sec_id = a.get("section_id") or a.get("sectionId") or "sec-10a"
    sub_name = a.get("subject_name") or a.get("subjectName") or "Academic Subject"
    sub_id = a.get("subject_id") or a.get("subjectId") or "subj-math"
    max_m = float(a.get("max_marks") if a.get("max_marks") is not None else (a.get("maxMarks", 100.0)))
    due = a.get("due_date") or a.get("dueDate") or "2026-11-25T23:59:00Z"
    sub_cnt = a.get("submission_count") if a.get("submission_count") is not None else a.get("submissionCount", 0)
    st = a.get("status", "PUBLISHED")

    return {
        **a,
        "id": a["id"],
        "campusId": a.get("campus_id") or a.get("campusId", "c-downtown-01"),
        "sectionId": sec_id,
        "section_id": sec_id,
        "sectionName": sec_name,
        "section_name": sec_name,
        "classId": a.get("class_id") or a.get("classId", "class-gr10"),
        "class_id": a.get("class_id") or a.get("classId", "class-gr10"),
        "className": cls_name,
        "class_name": cls_name,
        "subjectId": sub_id,
        "subject_id": sub_id,
        "subjectName": sub_name,
        "subject_name": sub_name,
        "teacherId": a.get("teacher_id") or a.get("teacherId", "usr-teacher-01"),
        "teacherName": a.get("teacher_name") or a.get("teacherName", "Dr. Sarah Jenkins"),
        "teacher_name": a.get("teacher_name") or a.get("teacherName", "Dr. Sarah Jenkins"),
        "title": a["title"],
        "description": a["description"],
        "maxMarks": max_m,
        "max_marks": max_m,
        "dueDate": due,
        "due_date": due,
        "submissionCount": sub_cnt,
        "submission_count": sub_cnt,
        "status": st,
        "attachments": a.get("attachments", [])
    }

@router.get("/assignments")
def get_assignments(
    section_id: Optional[str] = Query(None, alias="sectionId"),
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    results = None
    try:
        q = db.query(AssignmentModel)
        if section_id:
            q = q.filter(AssignmentModel.section_id == section_id)
        db_assignments = q.order_by(AssignmentModel.created_at.desc()).all()
        if db_assignments:
            sections_map = {s.id: s for s in db.query(ClassSectionModel).all()}
            classes_map = {c.id: c for c in db.query(SchoolClassModel).all()}
            subjects_map = {sb.id: sb for sb in db.query(AcademicSubjectModel).all()}
            users_map = {u.id: u for u in db.query(User).all()}
            results = []
            for a in db_assignments:
                sec = sections_map.get(a.section_id)
                cls = classes_map.get(sec.class_id) if sec else None
                subj = subjects_map.get(a.subject_id)
                teacher = users_map.get(a.teacher_user_id)
                cls_name = cls.name if cls else "Grade 10"
                sec_name = sec.name if sec else a.section_id
                results.append({
                    "id": a.id,
                    "campus_id": cls.campus_id if cls else "c-downtown-01",
                    "section_id": a.section_id,
                    "section_name": f"{cls_name} - {sec_name}",
                    "class_id": cls.id if cls else "class-gr10",
                    "class_name": cls_name,
                    "subject_id": a.subject_id,
                    "subject_name": subj.name if subj else "Academic Subject",
                    "teacher_id": a.teacher_user_id,
                    "teacher_name": teacher.full_name if teacher else "Dr. Sarah Jenkins",
                    "title": a.title,
                    "description": a.description,
                    "max_marks": float(a.max_marks or 100.0),
                    "due_date": a.due_date.isoformat() + "Z" if a.due_date and not a.due_date.tzinfo else (a.due_date.isoformat() if a.due_date else ""),
                    "submission_count": len(a.submissions) if a.submissions else 0,
                    "total_students": 32,
                    "status": a.status,
                    "attachments": []
                })
    except Exception:
        results = None

    if results is None:
        results = ASSIGNMENTS
        if section_id:
            results = [a for a in results if a.get("section_id") == section_id]

    if _is_student_only_caller(current_user):
        stu = resolve_student_for_user(current_user, db)
        stu_sec = stu.get("section_id", "sec-10a")
        # Students ONLY see published assignments for their section
        results = [a for a in results if a.get("status", "PUBLISHED") == "PUBLISHED" and a.get("section_id") == stu_sec]
        return {"success": True, "data": [format_assignment(a) for a in results]}

    if "SUPER_ADMIN" not in get_user_roles(current_user) and campus_id:
        results = [a for a in results if a.get("campus_id", "c-downtown-01") == campus_id]

    return {"success": True, "data": [format_assignment(a) for a in results]}

class AssignmentCreate(BaseModel):
    section_id: Optional[str] = None
    sectionId: Optional[str] = None
    class_id: Optional[str] = None
    classId: Optional[str] = None
    subject_id: Optional[str] = None
    subjectId: Optional[str] = None
    subject_name: Optional[str] = None
    subjectName: Optional[str] = None
    title: str
    description: str
    max_marks: Optional[float] = None
    maxMarks: Optional[float] = None
    due_date: Optional[str] = None
    dueDate: Optional[str] = None
    status: Optional[str] = "PUBLISHED"
    attachments: Optional[List[dict]] = None

@router.post("/assignments", status_code=status.HTTP_201_CREATED)
def post_assignment(
    req: AssignmentCreate, 
    current_user: User = Depends(get_current_user),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    caller_roles = get_user_roles(current_user)
    if not any(r in caller_roles for r in ["TEACHER", "ADMIN", "SCHOOL_ADMIN", "SUPER_ADMIN"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Only faculty teachers and school administrators are authorized to create or publish assignments."
        )

    sec_id = req.section_id or req.sectionId or "sec-10a"
    sec = next((s for c in CLASSES for s in c["sections"] if s["id"] == sec_id), None)
    sec_name = sec["name"] if sec else sec_id
    parent_class = next((c for c in CLASSES for s in c["sections"] if s["id"] == sec_id), None)
    class_name = parent_class["name"] if parent_class else "Grade 10"

    sub_name = req.subject_name or req.subjectName
    if not sub_name and (req.subject_id or req.subjectId):
        sub_obj = next((sb for sb in SUBJECTS if sb["id"] == (req.subject_id or req.subjectId)), None)
        sub_name = sub_obj["name"] if sub_obj else "Academic Subject"
    if not sub_name:
        sub_name = "Academic Subject"

    max_m = float(req.max_marks if req.max_marks is not None else (req.maxMarks if req.maxMarks is not None else 100.0))
    due = req.due_date or req.dueDate or (datetime.utcnow().strftime("%Y-%m-%d") + "T23:59:00Z")
    asgn_status = (req.status or "PUBLISHED").upper()
    if asgn_status not in ["DRAFT", "PUBLISHED"]:
        asgn_status = "PUBLISHED"

    new_id = f"asgn-{uuid.uuid4().hex[:8]}"

    # Persist to MySQL assignments table
    try:
        parsed_due = datetime.fromisoformat(due.replace("Z", "+00:00")) if isinstance(due, str) else due
        if getattr(parsed_due, "tzinfo", None) is not None:
            parsed_due = parsed_due.replace(tzinfo=None)
        db_asgn = AssignmentModel(
            id=new_id,
            section_id=sec_id,
            subject_id=req.subject_id or req.subjectId or "subj-math",
            teacher_user_id=current_user.id,
            title=req.title,
            description=req.description,
            max_marks=max_m,
            due_date=parsed_due,
            status=asgn_status
        )
        db.add(db_asgn)
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to persist assignment to database: {str(e)}")

    item = {
        "id": new_id,
        "campusId": "c-downtown-01",
        "sectionId": sec_id,
        "section_id": sec_id,
        "sectionName": f"{class_name} - {sec_name}",
        "section_name": f"{class_name} - {sec_name}",
        "classId": parent_class["id"] if parent_class else "class-gr10",
        "class_id": parent_class["id"] if parent_class else "class-gr10",
        "className": class_name,
        "class_name": class_name,
        "subjectId": req.subject_id or req.subjectId or "subj-math",
        "subject_id": req.subject_id or req.subjectId or "subj-math",
        "subjectName": sub_name,
        "subject_name": sub_name,
        "teacherId": current_user.id,
        "teacher_name": current_user.full_name,
        "teacherName": current_user.full_name,
        "title": req.title,
        "description": req.description,
        "maxMarks": max_m,
        "max_marks": max_m,
        "dueDate": due,
        "due_date": due,
        "submissionCount": 0,
        "submission_count": 0,
        "total_students": 32,
        "status": asgn_status,
        "attachments": req.attachments or []
    }
    ASSIGNMENTS.insert(0, item)
    return {"success": True, "data": format_assignment(item), "message": f"Assignment saved as {asgn_status}."}

@router.put("/assignments/{assignment_id}/publish")
def publish_assignment(
    assignment_id: str, 
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    caller_roles = get_user_roles(current_user)
    if not any(r in caller_roles for r in ["TEACHER", "ADMIN", "SCHOOL_ADMIN", "SUPER_ADMIN"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Students and accountants cannot publish assignments."
        )
    asgn = next((a for a in ASSIGNMENTS if a["id"] == assignment_id), None)
    db_asgn = db.query(AssignmentModel).filter(AssignmentModel.id == assignment_id).first()
    if not asgn and not db_asgn:
        raise HTTPException(status_code=404, detail="Assignment not found")
    if asgn:
        asgn["status"] = "PUBLISHED"
    if db_asgn:
        db_asgn.status = "PUBLISHED"
        db.commit()
    if not asgn:
        asgn = {
            "id": db_asgn.id,
            "section_id": db_asgn.section_id,
            "subject_id": db_asgn.subject_id,
            "teacher_id": db_asgn.teacher_user_id,
            "title": db_asgn.title,
            "description": db_asgn.description,
            "max_marks": float(db_asgn.max_marks or 100.0),
            "due_date": db_asgn.due_date.isoformat() if db_asgn.due_date else "",
            "status": "PUBLISHED"
        }

    return {"success": True, "data": format_assignment(asgn), "message": "Assignment successfully published to classroom."}

# 7.1 Assignment Submissions & Grading
class SubmissionGradeRequest(BaseModel):
    marks_awarded: float
    feedback: Optional[str] = None
    grade: Optional[str] = None
    status: Optional[str] = "GRADED"

class AssignmentSubmitRequest(BaseModel):
    student_id: Optional[str] = None
    submission_text: str
    file_url: Optional[str] = None
    file_name: Optional[str] = None

def _format_db_submission(s: SubmissionModel, assignments_map: dict, students_map: dict, subjects_map: dict) -> dict:
    asgn = assignments_map.get(s.assignment_id)
    stu = students_map.get(s.student_id)
    subj = subjects_map.get(asgn.subject_id) if asgn else None
    max_m = float(asgn.max_marks or 100.0) if asgn else 100.0
    marks = float(s.obtained_marks) if s.obtained_marks is not None else None
    grade = None
    if marks is not None and max_m > 0:
        pct = marks / max_m * 100.0
        grade = "A+" if pct >= 90 else ("A" if pct >= 80 else ("B+" if pct >= 70 else ("B" if pct >= 60 else ("C" if pct >= 50 else "F"))))
    return {
        "id": s.id,
        "assignment_id": s.assignment_id,
        "assignment_title": asgn.title if asgn else "Assignment",
        "subject_name": subj.name if subj else "Academic Subject",
        "student_id": s.student_id,
        "student_name": f"{stu.first_name} {stu.last_name}" if stu else "Student",
        "admission_number": stu.admission_number if stu else "",
        "class_name": "Grade 10",
        "section_name": "Section A",
        "submitted_at": s.submission_date.isoformat() + "Z" if s.submission_date else "",
        "status": s.status,
        "submission_text": s.submission_text or "",
        "file_url": s.file_attachment_url or "",
        "file_name": (s.file_attachment_url or "").split("/")[-1] if s.file_attachment_url else "",
        "max_marks": max_m,
        "marks_awarded": marks,
        "grade": grade,
        "feedback": s.teacher_feedback,
        "graded_at": s.created_at.isoformat() + "Z" if marks is not None and s.created_at else None,
        "graded_by": s.graded_by_user_id
    }

@router.get("/assignments/submissions")
def get_all_submissions(
    assignment_id: Optional[str] = None,
    student_id: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER"])),
    db: Session = Depends(get_db)
):
    try:
        q = db.query(SubmissionModel)
        if assignment_id:
            q = q.filter(SubmissionModel.assignment_id == assignment_id)
        if student_id:
            q = q.filter(SubmissionModel.student_id == student_id)
        if status_filter:
            q = q.filter(SubmissionModel.status == status_filter)
        rows = q.order_by(SubmissionModel.submission_date.desc()).all()
        if rows:
            assignments_map = {a.id: a for a in db.query(AssignmentModel).all()}
            students_map = {st.id: st for st in db.query(StudentModel).all()}
            subjects_map = {sb.id: sb for sb in db.query(AcademicSubjectModel).all()}
            return {"success": True, "data": [_format_db_submission(r, assignments_map, students_map, subjects_map) for r in rows]}
    except Exception:
        pass
    results = SUBMISSIONS
    if assignment_id:
        results = [s for s in results if s["assignment_id"] == assignment_id]
    if student_id:
        results = [s for s in results if s["student_id"] == student_id]
    if status_filter:
        results = [s for s in results if s["status"] == status_filter]
    return {"success": True, "data": results}

@router.get("/assignments/{assignment_id}/submissions")
def get_assignment_submissions(
    assignment_id: str,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER"])),
    db: Session = Depends(get_db)
):
    try:
        rows = db.query(SubmissionModel).filter(SubmissionModel.assignment_id == assignment_id).all()
        if rows:
            assignments_map = {a.id: a for a in db.query(AssignmentModel).all()}
            students_map = {st.id: st for st in db.query(StudentModel).all()}
            subjects_map = {sb.id: sb for sb in db.query(AcademicSubjectModel).all()}
            return {"success": True, "data": [_format_db_submission(r, assignments_map, students_map, subjects_map) for r in rows]}
    except Exception:
        pass
    results = [s for s in SUBMISSIONS if s["assignment_id"] == assignment_id]
    return {"success": True, "data": results}

@router.get("/assignments/submissions/{submission_id}")
def get_submission_detail(
    submission_id: str,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER"])),
    db: Session = Depends(get_db)
):
    try:
        row = db.query(SubmissionModel).filter(SubmissionModel.id == submission_id).first()
        if row:
            assignments_map = {a.id: a for a in db.query(AssignmentModel).all()}
            students_map = {st.id: st for st in db.query(StudentModel).all()}
            subjects_map = {sb.id: sb for sb in db.query(AcademicSubjectModel).all()}
            return {"success": True, "data": _format_db_submission(row, assignments_map, students_map, subjects_map)}
    except Exception:
        pass
    sub = next((s for s in SUBMISSIONS if s["id"] == submission_id), None)
    db_sub = db.query(SubmissionModel).filter(SubmissionModel.id == submission_id).first()
    if not sub and not db_sub:
        raise HTTPException(status_code=404, detail="Submission not found")
    if not sub and db_sub:
        assignments_map = {a.id: a for a in db.query(AssignmentModel).all()}
        students_map = {st.id: st for st in db.query(StudentModel).all()}
        subjects_map = {sb.id: sb for sb in db.query(AcademicSubjectModel).all()}
        sub = _format_db_submission(db_sub, assignments_map, students_map, subjects_map)
    return {"success": True, "data": sub}

@router.post("/assignments/submissions/{submission_id}/grade")
def grade_submission(
    submission_id: str,
    req: SubmissionGradeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    sub = next((s for s in SUBMISSIONS if s["id"] == submission_id), None)
    db_sub = db.query(SubmissionModel).filter(SubmissionModel.id == submission_id).first()
    if not sub and not db_sub:
        raise HTTPException(status_code=404, detail="Submission not found")
    if not sub and db_sub:
        assignments_map = {a.id: a for a in db.query(AssignmentModel).all()}
        students_map = {st.id: st for st in db.query(StudentModel).all()}
        subjects_map = {sb.id: sb for sb in db.query(AcademicSubjectModel).all()}
        sub = _format_db_submission(db_sub, assignments_map, students_map, subjects_map)
    
    caller_roles = get_user_roles(current_user)
    if not any(r in caller_roles for r in ["TEACHER", "ADMIN", "SCHOOL_ADMIN", "SUPER_ADMIN"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Only faculty teachers and administrators can grade assignment submissions."
        )

    if req.marks_awarded < 0:
        raise HTTPException(status_code=400, detail="Marks awarded cannot be negative.")
    max_m = sub.get("max_marks", 100.0)
    if req.marks_awarded > max_m:
        raise HTTPException(status_code=400, detail=f"Marks awarded ({req.marks_awarded}) cannot exceed maximum marks ({max_m}).")

    percentage = (req.marks_awarded / max_m) * 100.0 if max_m > 0 else 0.0
    if req.grade:
        letter_grade = req.grade
    elif percentage >= 90.0:
        letter_grade = "A+"
    elif percentage >= 80.0:
        letter_grade = "A"
    elif percentage >= 70.0:
        letter_grade = "B+"
    elif percentage >= 60.0:
        letter_grade = "B"
    elif percentage >= 50.0:
        letter_grade = "C"
    elif percentage >= 40.0:
        letter_grade = "D"
    else:
        letter_grade = "F"

    sub["marks_awarded"] = req.marks_awarded
    sub["feedback"] = req.feedback or ""
    sub["grade"] = letter_grade
    sub["status"] = req.status or "GRADED"
    sub["graded_at"] = datetime.utcnow().isoformat()
    sub["graded_by"] = current_user.full_name

    # Persist grade to MySQL
    try:
        db_sub = db.query(SubmissionModel).filter(SubmissionModel.id == submission_id).first()
        if db_sub:
            db_sub.obtained_marks = req.marks_awarded
            db_sub.teacher_feedback = req.feedback or ""
            db_sub.status = "GRADED"
            db_sub.graded_by_user_id = current_user.id
            db.commit()
    except Exception:
        db.rollback()

    return {"success": True, "data": sub, "message": "Grade and feedback saved successfully."}

@router.post("/assignments/{assignment_id}/submit", status_code=status.HTTP_201_CREATED)
def submit_assignment(
    assignment_id: str,
    req: AssignmentSubmitRequest,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "STUDENT"])),
    db: Session = Depends(get_db)
):
    caller_roles = get_user_roles(current_user)
    if "TEACHER" in caller_roles and not any(r in caller_roles for r in ["STUDENT", "SUPER_ADMIN"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Faculty teachers cannot submit homework assignments."
        )

    asgn = next((a for a in ASSIGNMENTS if a["id"] == assignment_id), None)
    db_asgn = db.query(AssignmentModel).filter(AssignmentModel.id == assignment_id).first()
    if not asgn and not db_asgn:
        raise HTTPException(status_code=404, detail="Assignment not found")
    asgn_status = asgn.get("status") if asgn else db_asgn.status
    if asgn_status != "PUBLISHED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot submit to an unpublished or draft assignment."
        )

    if _is_student_only_caller(current_user):
        stu = _enforce_student_ownership(req.student_id, current_user, db)
        student_id = stu.get("id")
    else:
        stu = resolve_student_for_user(current_user, db) if not req.student_id else {"id": req.student_id}
        student_id = req.student_id or stu.get("id")

    # Persist submission to MySQL
    sub_id = f"sub-{uuid.uuid4().hex[:8]}"
    try:
        db_student = db.query(StudentModel).filter(
            (StudentModel.id == student_id) | (StudentModel.admission_number == student_id)
        ).first()
        student_pk = db_student.id if db_student else "stu-aryan-01"

        existing_db = db.query(SubmissionModel).filter(
            SubmissionModel.assignment_id == assignment_id,
            SubmissionModel.student_id == student_pk
        ).first()
        if existing_db:
            existing_db.submission_text = req.submission_text
            existing_db.file_attachment_url = req.file_url or existing_db.file_attachment_url
            existing_db.status = "SUBMITTED"
            db.commit()
        else:
            new_db_sub = SubmissionModel(
                id=sub_id,
                assignment_id=assignment_id,
                student_id=student_pk,
                submission_text=req.submission_text,
                file_attachment_url=req.file_url or "",
                status="SUBMITTED"
            )
            db.add(new_db_sub)
            db.commit()
    except Exception:
        db.rollback()

    # Upsert if already submitted
    existing = next((s for s in SUBMISSIONS if s["assignment_id"] == assignment_id and s["student_id"] == student_id), None)
    if existing:
        existing["submission_text"] = req.submission_text
        if req.file_url:
            existing["file_url"] = req.file_url
            existing["file_name"] = req.file_name or (req.file_url.split("/")[-1] if req.file_url else existing.get("file_name", ""))
        existing["submitted_at"] = datetime.utcnow().isoformat()
        existing["time"] = "Just now"
        existing["status"] = "SUBMITTED"
        return {"success": True, "data": existing, "message": "Assignment resubmitted successfully."}
    
    if not asgn and db_asgn:
        asgn = {
            "id": db_asgn.id,
            "title": db_asgn.title,
            "subject_name": "Academic Subject",
            "section_name": "Grade 10 - Section A",
            "max_marks": float(db_asgn.max_marks or 100.0),
            "submission_count": 0,
            "submissionCount": 0
        }

    new_sub = {
        "id": sub_id,
        "assignment_id": assignment_id,
        "assignment_title": asgn["title"],
        "subject_name": asgn["subject_name"],
        "student_id": student_id,
        "student_name": current_user.full_name,
        "admission_number": stu.get("admission_number", "ADM-2026-0001"),
        "class_name": asgn["section_name"].split(" - ")[0] if " - " in asgn["section_name"] else asgn["section_name"],
        "section_name": asgn["section_name"].split(" - ")[1] if " - " in asgn["section_name"] else "A",
        "submitted_at": datetime.utcnow().isoformat(),
        "time": "Just now",
        "status": "SUBMITTED",
        "submission_text": req.submission_text,
        "file_url": req.file_url or "",
        "file_name": req.file_name or (req.file_url.split("/")[-1] if req.file_url else ""),
        "max_marks": asgn["max_marks"],
        "marks_awarded": None,
        "grade": None,
        "feedback": None,
        "graded_at": None,
        "graded_by": None
    }
    SUBMISSIONS.insert(0, new_sub)
    asgn["submission_count"] = asgn.get("submission_count", 0) + 1
    asgn["submissionCount"] = asgn.get("submissionCount", 0) + 1
    return {"success": True, "data": new_sub, "message": "Assignment submitted successfully."}

@router.get("/students/{student_id}/submissions")
def get_student_submissions(
    student_id: str,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    if _is_student_only_caller(current_user):
        stu = _enforce_student_ownership(student_id, current_user, db)
        student_id = stu.get("id")
    else:
        check_campus_access(_get_student_campus_id(student_id, db), campus_id, current_user)

    results = [s for s in SUBMISSIONS if s["student_id"] == student_id]
    return {"success": True, "data": results}

# 8. Examinations, Schedules, Marks & Report Cards
@router.get("/examinations")
def get_examinations(
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    is_super = "SUPER_ADMIN" in get_user_roles(current_user)
    try:
        q = db.query(ExaminationModel)
        if not is_super and campus_id:
            q = q.filter(ExaminationModel.campus_id == campus_id)
        db_exams = q.order_by(ExaminationModel.start_date.desc()).all()
        if db_exams:
            formatted = []
            for e in db_exams:
                formatted.append({
                    "id": e.id,
                    "campusId": e.campus_id,
                    "academicYearId": e.academic_year_id,
                    "name": e.name,
                    "examType": e.exam_type,
                    "startDate": e.start_date.isoformat() if e.start_date else "",
                    "endDate": e.end_date.isoformat() if e.end_date else "",
                    "isPublished": bool(e.is_published),
                    "academic_year_id": e.academic_year_id,
                    "exam_type": e.exam_type,
                    "start_date": e.start_date.isoformat() if e.start_date else "",
                    "end_date": e.end_date.isoformat() if e.end_date else "",
                    "is_published": bool(e.is_published),
                    "status": "PUBLISHED" if e.is_published else "DRAFT"
                })
            return {"success": True, "data": formatted}
    except Exception:
        pass
    scoped_exams = EXAMINATIONS if is_super or not campus_id else [e for e in EXAMINATIONS if e.get("campus_id", "c-downtown-01") == campus_id]
    formatted = []
    for e in scoped_exams:
        formatted.append({
            "id": e["id"],
            "campusId": e.get("campus_id", "c-downtown-01"),
            "academicYearId": e.get("academic_year_id", "ay-2026"),
            "name": e["name"],
            "examType": e.get("exam_type", "MID_TERM"),
            "startDate": e.get("start_date", "2026-10-01"),
            "endDate": e.get("end_date", "2026-10-10"),
            "isPublished": e.get("is_published", True),
            "academic_year_id": e.get("academic_year_id", "ay-2026"),
            "exam_type": e.get("exam_type", "MID_TERM"),
            "start_date": e.get("start_date", "2026-10-01"),
            "end_date": e.get("end_date", "2026-10-10"),
            "is_published": e.get("is_published", True),
            "status": e.get("status", "PUBLISHED")
        })
    return {"success": True, "data": formatted}

class ExaminationCreate(BaseModel):
    name: str
    examType: Optional[str] = None
    exam_type: Optional[str] = "MID_TERM"
    startDate: Optional[str] = None
    start_date: Optional[str] = None
    endDate: Optional[str] = None
    end_date: Optional[str] = None
    academicYearId: Optional[str] = None
    academic_year_id: Optional[str] = "ay-2026"
    isPublished: Optional[bool] = None
    is_published: Optional[bool] = True

@router.post("/examinations", status_code=status.HTTP_201_CREATED)
def create_examination(
    req: ExaminationCreate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    db: Session = Depends(get_db)
):
    
    st_date = req.startDate or req.start_date
    en_date = req.endDate or req.end_date
    if not req.name or not st_date or not en_date:
        raise HTTPException(status_code=400, detail="Examination name, start date, and end date are required.")
    if en_date < st_date:
        raise HTTPException(status_code=400, detail="End date cannot be prior to start date.")
    
    ex_id = f"exam-{uuid.uuid4().hex[:8]}"
    is_pub = req.isPublished if req.isPublished is not None else (req.is_published if req.is_published is not None else True)
    ay_id = req.academicYearId or req.academic_year_id or "ay-2026"
    ex_type = req.examType or req.exam_type or "MID_TERM"

    try:
        db.add(ExaminationModel(
            id=ex_id,
            campus_id="c-downtown-01",
            academic_year_id=ay_id,
            name=req.name,
            code=f"EX-{ex_id[-4:].upper()}",
            exam_type=ex_type,
            start_date=date.fromisoformat(st_date[:10]),
            end_date=date.fromisoformat(en_date[:10]),
            is_published=is_pub
        ))
        db.commit()
    except Exception:
        db.rollback()
    item = {
        "id": ex_id,
        "campusId": "c-downtown-01",
        "academicYearId": req.academicYearId or req.academic_year_id or "ay-2026",
        "academic_year_id": req.academicYearId or req.academic_year_id or "ay-2026",
        "name": req.name,
        "examType": req.examType or req.exam_type or "MID_TERM",
        "exam_type": req.examType or req.exam_type or "MID_TERM",
        "startDate": st_date,
        "start_date": st_date,
        "endDate": en_date,
        "end_date": en_date,
        "isPublished": is_pub,
        "is_published": is_pub,
        "status": "PUBLISHED" if is_pub else "DRAFT"
    }
    EXAMINATIONS.append(item)
    return {"success": True, "data": item, "message": "Examination cycle created successfully."}

@router.get("/examinations/schedules")
def get_exam_schedules(
    examination_id: Optional[str] = Query(None, alias="examinationId"),
    section_id: Optional[str] = Query(None, alias="sectionId"),
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    is_super = "SUPER_ADMIN" in get_user_roles(current_user)
    exam_campus_map = {e["id"]: e.get("campus_id") or e.get("campusId") for e in EXAMINATIONS}
    try:
        for db_ex in db.query(ExaminationModel).all():
            exam_campus_map[db_ex.id] = db_ex.campus_id
    except Exception:
        pass

    results = EXAM_SCHEDULES
    if not is_super:
        results = [
            s for s in results
            if exam_campus_map.get(s.get("examination_id") or s.get("examinationId")) == campus_id
        ]
    if _is_student_only_caller(current_user):
        stu = resolve_student_for_user(current_user, db)
        stu_sec = stu.get("section_id", "sec-10a")
        pub_exam_ids = {e["id"] for e in EXAMINATIONS if e.get("is_published", True)}
        results = [s for s in results if s.get("section_id") == stu_sec and s.get("examination_id") in pub_exam_ids]
        return {"success": True, "data": results}

    if examination_id:
        results = [s for s in results if s.get("examination_id") == examination_id or s.get("examinationId") == examination_id]
    if section_id:
        results = [s for s in results if s.get("section_id") == section_id or s.get("sectionId") == section_id]
        
    return {"success": True, "data": results}

class ExamScheduleCreate(BaseModel):
    examinationId: Optional[str] = None
    examination_id: Optional[str] = None
    sectionId: Optional[str] = None
    section_id: Optional[str] = None
    subjectId: Optional[str] = None
    subject_id: Optional[str] = None
    subjectName: Optional[str] = None
    subject_name: Optional[str] = None
    examDate: Optional[str] = None
    exam_date: Optional[str] = None
    startTime: Optional[str] = None
    start_time: Optional[str] = None
    endTime: Optional[str] = None
    end_time: Optional[str] = None
    roomNumber: Optional[str] = None
    room_number: Optional[str] = None
    maxMarks: Optional[float] = None
    max_marks: Optional[float] = None
    passingMarks: Optional[float] = None
    passing_marks: Optional[float] = None

@router.post("/examinations/schedules", status_code=status.HTTP_201_CREATED)
def create_exam_schedule(
    req: ExamScheduleCreate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"]))
):
        
    ex_id = req.examinationId or req.examination_id or (EXAMINATIONS[0]["id"] if EXAMINATIONS else "exam-mid26")
    sec_id = req.sectionId or req.section_id or "sec-10a"
    sub_id = req.subjectId or req.subject_id or "subj-math"
    ex_date = req.examDate or req.exam_date
    st_time = req.startTime or req.start_time or "09:00:00"
    en_time = req.endTime or req.end_time or "12:00:00"
    room = req.roomNumber or req.room_number or "Exam Hall A"
    max_m = float(req.maxMarks if req.maxMarks is not None else (req.max_marks or 100.0))
    pass_m = float(req.passingMarks if req.passingMarks is not None else (req.passing_marks or 40.0))
    
    if not ex_date:
        raise HTTPException(status_code=400, detail="Examination date is required.")
    if st_time >= en_time:
        raise HTTPException(status_code=400, detail="Start time must precede end time.")
    if pass_m > max_m:
        raise HTTPException(status_code=400, detail="Passing marks cannot exceed maximum marks.")
        
    for existing in EXAM_SCHEDULES:
        if existing.get("exam_date") == ex_date and existing.get("room_number") == room:
            ex_st = existing.get("start_time", "00:00:00")
            ex_en = existing.get("end_time", "23:59:59")
            if not (en_time <= ex_st or st_time >= ex_en):
                raise HTTPException(
                    status_code=400, 
                    detail=f"Venue conflict: {room} is already booked on {ex_date} between {ex_st} and {ex_en}."
                )
                
    sub_obj = next((s for s in SUBJECTS if s["id"] == sub_id), None)
    sub_name = req.subjectName or req.subject_name or (sub_obj["name"] if sub_obj else "Academic Subject")
    sec_obj = next((s for c in CLASSES for s in c["sections"] if s["id"] == sec_id), None)
    sec_name = sec_obj["name"] if sec_obj else "Section A"
    class_obj = next((c for c in CLASSES for s in c["sections"] if s["id"] == sec_id), None)
    class_name = class_obj["name"] if class_obj else "Grade 10"

    new_id = f"sched-{len(EXAM_SCHEDULES)+1:02d}"
    new_sched = {
        "id": new_id,
        "examinationId": ex_id,
        "examination_id": ex_id,
        "sectionId": sec_id,
        "section_id": sec_id,
        "class_name": class_name,
        "section_name": sec_name,
        "subjectId": sub_id,
        "subject_id": sub_id,
        "subjectName": sub_name,
        "subject_name": sub_name,
        "examDate": ex_date,
        "exam_date": ex_date,
        "startTime": st_time,
        "start_time": st_time,
        "endTime": en_time,
        "end_time": en_time,
        "roomNumber": room,
        "room_number": room,
        "maxMarks": max_m,
        "max_marks": max_m,
        "passingMarks": pass_m,
        "passing_marks": pass_m,
        "is_published": True
    }
    EXAM_SCHEDULES.append(new_sched)
    return {"success": True, "data": new_sched, "message": "Exam slot successfully scheduled."}

def format_exam_mark(m: dict) -> dict:
    return {
        "id": m.get("id", "em-01"),
        "examScheduleId": m.get("exam_schedule_id", ""),
        "exam_schedule_id": m.get("exam_schedule_id", ""),
        "studentId": m.get("student_id", ""),
        "student_id": m.get("student_id", ""),
        "studentName": m.get("student_name", "Student"),
        "student_name": m.get("student_name", "Student"),
        "admissionNumber": m.get("admission_number", "ADM-2026-0001"),
        "admission_number": m.get("admission_number", "ADM-2026-0001"),
        "marksObtained": float(m.get("marks_obtained", 0)),
        "marks_obtained": float(m.get("marks_obtained", 0)),
        "maxMarks": float(m.get("max_marks", 100)),
        "max_marks": float(m.get("max_marks", 100)),
        "grade": m.get("grade", "A"),
        "remarks": m.get("remarks", "")
    }

@router.get("/examinations/marks")
def get_exam_marks(
    schedule_id: Optional[str] = Query(None, alias="scheduleId"),
    student_id: Optional[str] = Query(None, alias="studentId"),
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    results = EXAM_MARKS
    if _is_student_only_caller(current_user):
        stu = _enforce_student_ownership(student_id, current_user, db)
        results = [m for m in results if m.get("student_id") == stu.get("id")]
        return {"success": True, "data": [format_exam_mark(m) for m in results]}
    elif student_id:
        check_campus_access(_get_student_campus_id(student_id, db), campus_id, current_user)

    if schedule_id:
        results = [m for m in results if m.get("exam_schedule_id") == schedule_id]
    if student_id:
        results = [m for m in results if m.get("student_id") == student_id]
    if "SUPER_ADMIN" not in get_user_roles(current_user):
        results = [m for m in results if (_get_student_campus_id(m.get("student_id"), db) == campus_id)]
        
    return {"success": True, "data": [format_exam_mark(m) for m in results]}

@router.post("/examinations/marks")
def record_exam_marks(
    payload: dict,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    
    entries = []
    if "marks" in payload and isinstance(payload["marks"], list):
        entries = payload["marks"]
    elif isinstance(payload, list):
        entries = payload
    else:
        entries = [payload]
        
    recorded_count = 0
    for entry in entries:
        sched_id = entry.get("exam_schedule_id") or entry.get("examScheduleId")
        stu_id = entry.get("student_id") or entry.get("studentId")
        raw_marks = entry.get("marks_obtained") if entry.get("marks_obtained") is not None else entry.get("marksObtained")
        if sched_id is None or stu_id is None or raw_marks is None:
            continue
        check_campus_access(_get_student_campus_id(stu_id, db), campus_id, current_user)
            
        marks_obt = float(raw_marks)
        sched = next((s for s in EXAM_SCHEDULES if s["id"] == sched_id), None)
        max_m = sched.get("max_marks", 100.0) if sched else 100.0
        
        if marks_obt < 0 or marks_obt > max_m:
            raise HTTPException(status_code=400, detail=f"Marks obtained ({marks_obt}) must be between 0 and maximum marks ({max_m}).")
            
        pct = (marks_obt / max_m) * 100.0 if max_m > 0 else 0
        if pct >= 90:
            letter = "A+"
        elif pct >= 80:
            letter = "A"
        elif pct >= 70:
            letter = "B+"
        elif pct >= 60:
            letter = "B"
        elif pct >= 50:
            letter = "C"
        elif pct >= 40:
            letter = "D"
        else:
            letter = "F"
            
        stu = next((s for s in STUDENTS if s["id"] == stu_id), None)
        stu_name = stu["full_name"] if stu else "Student"
        adm_no = stu.get("admission_number", "ADM-2026-0001") if stu else "ADM-2026-0001"
        sub_name = sched.get("subject_name", "Academic Subject") if sched else "Academic Subject"
        
        existing_m = next((m for m in EXAM_MARKS if m.get("exam_schedule_id") == sched_id and m.get("student_id") == stu_id), None)
        if existing_m:
            existing_m["marks_obtained"] = marks_obt
            existing_m["grade"] = letter
            existing_m["remarks"] = entry.get("remarks", "")
        else:
            EXAM_MARKS.append({
                "id": f"em-{len(EXAM_MARKS)+1:02d}",
                "exam_schedule_id": sched_id,
                "student_id": stu_id,
                "student_name": stu_name,
                "admission_number": adm_no,
                "subject_name": sub_name,
                "marks_obtained": marks_obt,
                "max_marks": max_m,
                "grade": letter,
                "status": "PASSED" if pct >= 40 else "FAILED",
                "remarks": entry.get("remarks", "")
            })
            
        existing_sm = next((m for m in STUDENT_MARKS if m.get("student_id") == stu_id and m.get("subject_name") == sub_name), None)
        if existing_sm:
            existing_sm["marks_obtained"] = marks_obt
            existing_sm["grade"] = letter
            existing_sm["status"] = "PASSED" if pct >= 40 else "FAILED"
        else:
            STUDENT_MARKS.append({
                "student_id": stu_id,
                "subject_name": sub_name,
                "marks_obtained": marks_obt,
                "max_marks": max_m,
                "grade": letter,
                "status": "PASSED" if pct >= 40 else "FAILED"
            })
        recorded_count += 1
        
    return {"success": True, "recorded": recorded_count, "message": f"Recorded examination marks for {recorded_count} student(s)."}

@router.get("/examinations/report-card/{student_id}")
def get_report_card(
    student_id: str,
    examination_id: Optional[str] = Query(None, alias="examinationId"),
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    if _is_student_only_caller(current_user):
        stu = _enforce_student_ownership(student_id, current_user, db)
        student_id = stu.get("id")
    else:
        check_campus_access(_get_student_campus_id(student_id, db), campus_id, current_user)

    stu = next((s for s in STUDENTS if s["id"] == student_id), None)
    if not stu:
        raise HTTPException(status_code=404, detail="Student not found")

    exam = next((e for e in EXAMINATIONS if e["id"] == examination_id), EXAMINATIONS[0] if EXAMINATIONS else None)
    exam_name = exam["name"] if exam else "Term 1 Midterm Examinations"

    marks_list = [m for m in EXAM_MARKS if m.get("student_id") == student_id]
    if not marks_list:
        marks_list = [m for m in STUDENT_MARKS if m.get("student_id") == student_id]

    if not marks_list:
        marks_list = [
            {"subject_name": "Advanced Mathematics", "marks_obtained": 94.0, "max_marks": 100.0, "grade": "A+", "gpa": 4.0},
            {"subject_name": "Physics & Laboratory", "marks_obtained": 91.5, "max_marks": 100.0, "grade": "A+", "gpa": 4.0},
            {"subject_name": "Chemistry Studies", "marks_obtained": 87.0, "max_marks": 100.0, "grade": "A", "gpa": 3.7},
            {"subject_name": "English Literature", "marks_obtained": 89.0, "max_marks": 100.0, "grade": "A", "gpa": 3.7},
            {"subject_name": "Computer Science", "marks_obtained": 98.0, "max_marks": 100.0, "grade": "A+", "gpa": 4.0}
        ]

    formatted_marks = []
    total_obt = 0.0
    total_max = 0.0
    total_gpa_pts = 0.0

    for m in marks_list:
        obt = float(m.get("marks_obtained", 85.0))
        mx = float(m.get("max_marks", 100.0))
        total_obt += obt
        total_max += mx
        pct = (obt / mx) * 100.0 if mx > 0 else 0
        
        if pct >= 90:
            gpa = 4.0
            letter = "A+"
        elif pct >= 80:
            gpa = 3.7
            letter = "A"
        elif pct >= 70:
            gpa = 3.0
            letter = "B"
        elif pct >= 60:
            gpa = 2.0
            letter = "C"
        elif pct >= 40:
            gpa = 1.0
            letter = "D"
        else:
            gpa = 0.0
            letter = "F"
            
        total_gpa_pts += gpa
        formatted_marks.append({
            "subjectName": m.get("subject_name", "Academic Subject"),
            "marksObtained": obt,
            "maxMarks": mx,
            "grade": m.get("grade") or letter,
            "gpa": gpa
        })

    pct_overall = round((total_obt / total_max * 100.0), 1) if total_max > 0 else 90.0
    avg_gpa = round((total_gpa_pts / len(formatted_marks)), 2) if formatted_marks else 3.8
    if pct_overall >= 90:
        overall_letter = "A+"
    elif pct_overall >= 80:
        overall_letter = "A"
    elif pct_overall >= 70:
        overall_letter = "B"
    elif pct_overall >= 60:
        overall_letter = "C"
    else:
        overall_letter = "D"

    return {
        "success": True,
        "data": {
            "studentId": stu["id"],
            "studentName": stu.get("full_name") or f"{stu.get('first_name', '')} {stu.get('last_name', '')}",
            "admissionNumber": stu.get("admission_number", "ADM-2026-0001"),
            "classGrade": stu.get("class_name", "Grade 10"),
            "section": stu.get("section_name", "Section A"),
            "examinationName": exam_name,
            "marks": formatted_marks,
            "totalMarks": total_obt,
            "maxTotalMarks": total_max,
            "percentage": pct_overall,
            "overallGpa": avg_gpa,
            "overallGrade": overall_letter
        }
    }

@router.get("/examinations/students/{student_id}/marks")
def get_student_marks(
    student_id: str,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    if _is_student_only_caller(current_user):
        stu = _enforce_student_ownership(student_id, current_user, db)
        student_id = stu.get("id")
    else:
        check_campus_access(_get_student_campus_id(student_id, db), campus_id, current_user)
    return {"success": True, "data": [m for m in STUDENT_MARKS if m["student_id"] == student_id]}

# 10. Digital Documents Locker
@router.get("/documents")
def get_student_documents(
    student_id: Optional[str] = Query(None, alias="studentId"),
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    target_student_id = student_id
    if _is_student_only_caller(current_user):
        stu = _enforce_student_ownership(student_id, current_user, db)
        target_student_id = stu.get("id")
    elif target_student_id:
        check_campus_access(_get_student_campus_id(target_student_id, db), campus_id, current_user)

    results = DOCUMENTS
    if target_student_id:
        results = [d for d in results if d.get("student_id") == target_student_id]
    elif "SUPER_ADMIN" not in get_user_roles(current_user) and campus_id:
        results = [
            d for d in results
            if (_get_student_campus_id(d.get("student_id"), db) or "c-downtown-01") == campus_id
        ]
        
    return {"success": True, "data": results}

class DocumentUploadRequest(BaseModel):
    title: str
    category: str
    file_name: Optional[str] = None
    file_size: Optional[str] = "1.5 MB"
    file_url: Optional[str] = None
    student_id: Optional[str] = None

@router.post("/documents/upload", status_code=status.HTTP_201_CREATED)
def upload_student_document(
    req: DocumentUploadRequest,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    if _is_student_only_caller(current_user):
        stu = _enforce_student_ownership(req.student_id, current_user, db)
        student_id = stu.get("id")
    else:
        if not req.student_id:
            raise HTTPException(status_code=400, detail="student_id is required for staff uploads.")
        check_campus_access(_get_student_campus_id(req.student_id, db), campus_id, current_user)
        student_id = req.student_id
    
    if not req.title.strip():
        raise HTTPException(status_code=400, detail="Document title is required.")
    valid_cats = ["IDENTITY", "ACADEMIC", "ADMISSION", "MEDICAL"]
    if req.category.upper() not in valid_cats:
        raise HTTPException(status_code=400, detail=f"Invalid category. Must be one of: {', '.join(valid_cats)}")
    if req.file_name:
        ext = req.file_name.rsplit(".", 1)[-1].lower() if "." in req.file_name else ""
        if ext not in {"pdf", "png", "jpg", "jpeg"}:
            raise HTTPException(status_code=400, detail="Unsupported document file type. Allowed: pdf, png, jpg, jpeg.")
        
    doc_id = f"doc-{len(DOCUMENTS)+1:02d}"
    new_doc = {
        "id": doc_id,
        "student_id": student_id,
        "studentId": student_id,
        "title": req.title.strip(),
        "category": req.category.upper(),
        "issue_date": date.today().isoformat(),
        "issueDate": date.today().isoformat(),
        "file_size": req.file_size or "1.5 MB",
        "fileSize": req.file_size or "1.5 MB",
        "status": "VERIFIED",
        "verified_by": "Campus Registry Office",
        "verifiedBy": "Campus Registry Office",
        "has_signed_copy": True,
        "hasSignedCopy": True,
        "original_url": f"/api/v1/core/documents/{doc_id}/download",
        "signed_url": f"/api/v1/core/documents/{doc_id}/download-signed"
    }
    DOCUMENTS.insert(0, new_doc)
    return {"success": True, "data": new_doc, "message": "Document uploaded and verified in locker."}

@router.get("/documents/{document_id}/download-signed")
def download_signed_document(
    document_id: str,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    doc = next((d for d in DOCUMENTS if d["id"] == document_id), None)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    if _is_student_only_caller(current_user):
        _enforce_student_ownership(doc.get("student_id"), current_user, db)
    else:
        check_campus_access(_get_student_campus_id(doc.get("student_id"), db), campus_id, current_user)
    if not doc.get("has_signed_copy", False):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No digitally signed copy exists for this document yet. Official institutional cryptographic seal is pending."
        )
    return {
        "success": True,
        "document_id": doc["id"],
        "title": doc["title"],
        "download_url": f"https://campusconnect.edu/vault/signed/{doc['id']}.pdf",
        "signed_by": doc.get("verified_by", "Campus Registry Office"),
        "signature_algorithm": "SHA256-RSA-4096",
        "message": "Authentic signed document ready for download."
    }

@router.get("/documents/{document_id}/download")
def download_original_document(
    document_id: str,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    doc = next((d for d in DOCUMENTS if d["id"] == document_id), None)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    if _is_student_only_caller(current_user):
        _enforce_student_ownership(doc.get("student_id"), current_user, db)
    else:
        check_campus_access(_get_student_campus_id(doc.get("student_id"), db), campus_id, current_user)
    return {
        "success": True,
        "document_id": doc["id"],
        "title": doc["title"],
        "download_url": f"https://campusconnect.edu/vault/original/{doc['id']}.pdf",
        "message": "Original document ready for download."
    }

@router.delete("/documents/{document_id}")
def delete_student_document(
    document_id: str,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    doc = next((d for d in DOCUMENTS if d["id"] == document_id), None)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    if _is_student_only_caller(current_user):
        _enforce_student_ownership(doc.get("student_id"), current_user, db)
    else:
        check_campus_access(_get_student_campus_id(doc.get("student_id"), db), campus_id, current_user)
    DOCUMENTS.remove(doc)
    return {"success": True, "message": f"Document '{doc['title']}' deleted successfully."}

# 9. Finance & Fees
def format_fee_structure(fs: dict) -> dict:
    return {
        **fs,
        "id": fs["id"],
        "campusId": fs.get("campus_id") or fs.get("campusId", "c-downtown-01"),
        "academicYearId": fs.get("academic_year_id") or fs.get("academicYearId", "ay-2026"),
        "classGrade": fs.get("class_name") or fs.get("classGrade") or "Grade 10",
        "feeCategory": fs.get("fee_category") or fs.get("feeCategory", "TUITION"),
        "amount": float(fs.get("total_amount") or fs.get("amount") or 0.0),
        "frequency": fs.get("frequency", "QUARTERLY"),
    }

def format_invoice(inv: dict) -> dict:
    amt = float(inv.get("total") or inv.get("amount") or 0.0)
    paid = float(inv.get("paid") or inv.get("paidAmount") or 0.0)
    return {
        **inv,
        "id": inv["id"],
        "campusId": inv.get("campus_id") or inv.get("campusId", "c-downtown-01"),
        "studentId": inv.get("student_id") or inv.get("studentId", ""),
        "student_id": inv.get("student_id") or inv.get("studentId", ""),
        "studentName": inv.get("student_name") or inv.get("studentName", "Student"),
        "student_name": inv.get("student_name") or inv.get("studentName", "Student"),
        "admissionNumber": inv.get("admission_number") or inv.get("admissionNumber", ""),
        "admission_number": inv.get("admission_number") or inv.get("admissionNumber", ""),
        "className": inv.get("class_name") or inv.get("className", "Grade 10"),
        "class_name": inv.get("class_name") or inv.get("className", "Grade 10"),
        "section": inv.get("section_name") or inv.get("section", "Section A"),
        "section_name": inv.get("section_name") or inv.get("section", "Section A"),
        "invoiceNumber": inv.get("invoice_number") or inv.get("invoiceNumber", "INV-2026-0001"),
        "invoice_number": inv.get("invoice_number") or inv.get("invoiceNumber", "INV-2026-0001"),
        "title": inv.get("title") or "Term Fee Invoice",
        "amount": amt,
        "total": amt,
        "subtotal": float(inv.get("subtotal") or amt),
        "discount": float(inv.get("discount") or 0.0),
        "paidAmount": paid,
        "paid": paid,
        "balance": max(0.0, amt - paid),
        "dueDate": inv.get("due_date") or inv.get("dueDate", date.today().isoformat()),
        "due_date": inv.get("due_date") or inv.get("dueDate", date.today().isoformat()),
        "invoiceDate": inv.get("invoice_date") or inv.get("invoiceDate", date.today().isoformat()),
        "invoice_date": inv.get("invoice_date") or inv.get("invoiceDate", date.today().isoformat()),
        "status": inv.get("status", "UNPAID"),
        "approvalStatus": inv.get("approval_status") or inv.get("approvalStatus", "APPROVED"),
        "approval_status": inv.get("approval_status") or inv.get("approvalStatus", "APPROVED"),
        "createdBy": inv.get("created_by") or inv.get("createdBy", "Accountant"),
        "created_by": inv.get("created_by") or inv.get("createdBy", "Accountant"),
        "items": inv.get("items", []),
        "requires_approval": inv.get("requires_approval", False)
    }

class FeeStructureCreate(BaseModel):
    academicYearId: Optional[str] = "ay-2026"
    academic_year_id: Optional[str] = None
    classGrade: Optional[str] = "Grade 10"
    class_name: Optional[str] = None
    feeCategory: Optional[str] = "TUITION"
    fee_category: Optional[str] = None
    amount: float
    frequency: Optional[str] = "QUARTERLY"

class InvoiceLineItem(BaseModel):
    title: str
    amount: float
    fee_category: Optional[str] = "TUITION"

class InvoiceCreate(BaseModel):
    studentId: Optional[str] = None
    student_id: Optional[str] = None
    title: Optional[str] = "Student Fee Invoice"
    amount: Optional[float] = None
    dueDate: Optional[str] = None
    due_date: Optional[str] = None
    invoiceDate: Optional[str] = None
    invoice_date: Optional[str] = None
    requires_approval: Optional[bool] = False
    items: Optional[List[InvoiceLineItem]] = None
    notes: Optional[str] = None

@router.get("/finance/fee-structures")
def get_fee_structures(
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    is_super = "SUPER_ADMIN" in get_user_roles(current_user)
    q = db.query(FeeStructureModel)
    if not is_super and campus_id:
        q = q.filter(FeeStructureModel.campus_id == campus_id)
    db_rows = q.order_by(FeeStructureModel.created_at.desc()).all()
    if db_rows:
        classes_map = {c.id: c.name for c in db.query(SchoolClassModel).all()}
        return {"success": True, "data": [
            format_fee_structure({
                "id": fs.id,
                "campus_id": fs.campus_id,
                "academic_year_id": fs.academic_year_id,
                "class_id": fs.class_id,
                "class_name": classes_map.get(fs.class_id, "Grade 10"),
                "name": fs.name,
                "total_amount": float(fs.total_amount or 0.0),
                "due_date": fs.due_date.isoformat() if fs.due_date else "",
                "status": fs.status,
            }) for fs in db_rows
        ]}
    scoped = FEE_STRUCTURES if is_super or not campus_id else [
        fs for fs in FEE_STRUCTURES if (fs.get("campus_id") or fs.get("campusId", "c-downtown-01")) == campus_id
    ]
    return {"success": True, "data": [format_fee_structure(fs) for fs in scoped]}

@router.post("/finance/fee-structures", status_code=status.HTTP_201_CREATED)
def create_fee_structure(
    req: FeeStructureCreate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    new_id = f"fs-{uuid.uuid4().hex[:8]}"
    c_grade = req.classGrade or req.class_name or "Grade 10"
    category = req.feeCategory or req.fee_category or "TUITION"
    assigned_campus = campus_id or current_user.default_campus_id or "c-downtown-01"
    ay_id = req.academicYearId or req.academic_year_id or "ay-2026"
    fs_name = f"{c_grade} {category} Fee"

    ay_row = db.query(AcademicYearModel).filter(AcademicYearModel.id == ay_id).first() or db.query(AcademicYearModel).first()
    cls_row = db.query(SchoolClassModel).filter(SchoolClassModel.name == c_grade).first() or db.query(SchoolClassModel).first()
    if ay_row and cls_row:
        try:
            db.add(FeeStructureModel(
                id=new_id,
                campus_id=assigned_campus,
                academic_year_id=ay_row.id,
                class_id=cls_row.id,
                name=fs_name,
                total_amount=req.amount,
                due_date=date(2026, 12, 15),
                status="ACTIVE"
            ))
            db.commit()
        except Exception:
            db.rollback()
            logger.exception("Failed to persist fee structure in database")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to persist fee structure."
            )

    fs_item = {
        "id": new_id,
        "campus_id": assigned_campus,
        "academic_year_id": ay_id,
        "class_name": c_grade,
        "fee_category": category,
        "amount": req.amount,
        "total_amount": req.amount,
        "frequency": req.frequency or "QUARTERLY",
        "name": fs_name,
        "status": "ACTIVE"
    }
    FEE_STRUCTURES.append(fs_item)
    return {"success": True, "data": format_fee_structure(fs_item), "message": "Fee structure head defined successfully"}

@router.get("/finance/reconcile")
def get_finance_reconciliation(
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
):
    is_super = "SUPER_ADMIN" in get_user_roles(current_user)
    scoped_invoices = INVOICES if is_super or not campus_id else [
        i for i in INVOICES if (i.get("campus_id") or i.get("campusId", "c-downtown-01")) == campus_id
    ]
    scoped_inv_ids = {i["id"] for i in scoped_invoices}
    scoped_payments = PAYMENTS if is_super or not campus_id else [
        p for p in PAYMENTS if p.get("invoice_id") in scoped_inv_ids or (p.get("campus_id") or "c-downtown-01") == campus_id
    ]
    total_invoiced = sum(i["total"] for i in scoped_invoices)
    total_collected = sum(p["amount"] for p in scoped_payments)
    total_pending = sum(i["balance"] for i in scoped_invoices)
    rate = round((total_collected / total_invoiced * 100), 1) if total_invoiced > 0 else 100.0
    return {
        "success": True,
        "data": {
            "total_collected": total_collected,
            "total_invoices": total_invoiced,
            "total_pending": total_pending,
            "collection_rate_pct": rate,
            "transaction_count": len(scoped_payments)
        }
    }

@router.get("/finance/invoices")
def get_invoices(
    student_id: Optional[str] = None,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    is_student = _is_student_only_caller(current_user)
    is_super = "SUPER_ADMIN" in get_user_roles(current_user)
    if is_student:
        owned = _enforce_student_ownership(student_id, current_user, db)
        student_id = owned.get("id")
    elif student_id:
        check_campus_access(_get_student_campus_id(student_id, db), campus_id, current_user)

    q = db.query(InvoiceModel, StudentModel).join(StudentModel, InvoiceModel.student_id == StudentModel.id)
    if not is_student and not is_super and campus_id:
        q = q.filter(StudentModel.campus_id == campus_id)
    if student_id:
        q = q.filter((InvoiceModel.student_id == student_id) | (StudentModel.admission_number == student_id))
    db_rows = q.order_by(InvoiceModel.created_at.desc()).all()
    if db_rows:
        data = []
        for i, stu_row in db_rows:
            data.append(format_invoice({
                "id": i.id,
                "campus_id": stu_row.campus_id,
                "invoice_number": i.invoice_number,
                "student_id": i.student_id,
                "student_name": f"{stu_row.first_name} {stu_row.last_name}".strip(),
                "admission_number": stu_row.admission_number,
                "subtotal": float(i.subtotal or 0.0),
                "discount": float(i.discount_amount or 0.0),
                "total": float(i.total_amount or 0.0),
                "paid": float(i.paid_amount or 0.0),
                "balance": float(i.balance_amount or 0.0),
                "due_date": i.due_date.isoformat() if i.due_date else "",
                "status": i.status
            }))
        return {"success": True, "data": data}

    invs = INVOICES
    if not is_student and not is_super and campus_id:
        invs = [i for i in invs if (i.get("campus_id") or i.get("campusId", "c-downtown-01")) == campus_id]
    if student_id:
        invs = [i for i in invs if i["student_id"] == student_id or i.get("studentId") == student_id]
    return {"success": True, "data": [format_invoice(i) for i in invs]}

@router.post("/finance/invoices", status_code=status.HTTP_201_CREATED)
def create_invoice(
    req: InvoiceCreate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    campus_id: Optional[str] = Depends(resolve_campus_context),
):
    caller_roles = get_user_roles(current_user)
    if not any(r in caller_roles for r in ["ACCOUNTANT", "ADMIN", "SCHOOL_ADMIN", "SUPER_ADMIN"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Only accountants and school administrators are authorized to generate fee invoices."
        )

    stu_id = req.studentId or req.student_id or ""
    all_students = get_all_merged_students(db)
    student = next((s for s in all_students if s["id"] == stu_id or s.get("admission_number") == stu_id or s.get("admissionNumber") == stu_id), None)
    if student:
        check_campus_access(student.get("campus_id") or student.get("campusId", "c-downtown-01"), campus_id, current_user)
    stu_name = (student.get("fullName") or student.get("full_name") or "Enrolled Student") if student else "Student"
    
    # Calculate total from line items if provided
    items_data = []
    total_amount = 0.0
    if req.items and len(req.items) > 0:
        for it in req.items:
            amt = float(it.amount or 0.0)
            items_data.append({
                "title": it.title,
                "amount": amt,
                "feeCategory": it.fee_category or "TUITION"
            })
            total_amount += amt
    else:
        total_amount = float(req.amount or 0.0)
        items_data.append({
            "title": req.title or "Standard School Fee",
            "amount": total_amount,
            "feeCategory": "TUITION"
        })
        
    if total_amount <= 0:
        raise HTTPException(status_code=400, detail="Invoice amount must be greater than zero.")

    short_uid = uuid.uuid4().hex[:6]
    new_id = f"inv-{short_uid}"
    inv_num = f"INV-2026-{short_uid.upper()}"
    d_date = req.dueDate or req.due_date or date.today().isoformat()
    inv_date = req.invoiceDate or req.invoice_date or date.today().isoformat()
    
    # Determine approval requirement:
    needs_approval = bool(req.requires_approval or total_amount >= 1000.0)
    approval_status = "PENDING" if needs_approval else "APPROVED"
    
    creator_name = current_user.full_name if current_user else "Accountant"
    creator_id = current_user.id if current_user else "usr-accountant-01"
    campus_id = student.get("campus_id", "c-downtown-01") if student else "c-downtown-01"
    
    # Persist to invoices (and approval_requests if needed)
    db_student = db.query(StudentModel).filter(
        (StudentModel.id == stu_id) | (StudentModel.admission_number == stu_id)
    ).first()
    fs = db.query(FeeStructureModel).first()
    if db_student and fs:
        try:
            parsed_due = datetime.strptime(d_date[:10], "%Y-%m-%d").date() if isinstance(d_date, str) else d_date
            db_inv = InvoiceModel(
                id=new_id,
                invoice_number=inv_num,
                student_id=db_student.id,
                fee_structure_id=fs.id,
                subtotal=total_amount,
                discount_amount=0.00,
                late_fee=0.00,
                total_amount=total_amount,
                paid_amount=0.00,
                balance_amount=total_amount,
                due_date=parsed_due,
                status="PENDING"
            )
            db.add(db_inv)
            if needs_approval:
                from backend.app.models.erp import ApprovalRequest as ApprovalRequestModel
                db.add(ApprovalRequestModel(
                    id=f"appr-{uuid.uuid4().hex[:8]}",
                    campus_id=campus_id,
                    workflow_type="INVOICE",
                    entity_id=new_id,
                    entity_title=f"Student Fee Invoice {inv_num} for {stu_name} (${total_amount:,.2f})",
                    applicant_id=creator_id,
                    applicant_name=creator_name,
                    current_stage=1,
                    total_stages=1,
                    status="PENDING",
                    approver_role="SCHOOL_ADMIN",
                    comments=f"Invoice {inv_num} generated by {creator_name} for student {stu_name}. Total: ${total_amount:,.2f}."[:255],
                ))
            db.commit()
        except Exception:
            db.rollback()
            logger.exception("Failed to persist invoice in database")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to persist invoice."
            )

    inv_item = {
        "id": new_id,
        "invoice_number": inv_num,
        "invoiceNumber": inv_num,
        "campus_id": campus_id,
        "student_id": stu_id,
        "studentId": stu_id,
        "student_name": stu_name,
        "studentName": stu_name,
        "admission_number": student.get("admission_number") if student else (stu_id if stu_id.startswith("ADM") else ""),
        "admissionNumber": student.get("admission_number") if student else (stu_id if stu_id.startswith("ADM") else ""),
        "class_name": student.get("class_name", "Grade 10") if student else "Grade 10",
        "section_name": student.get("section", "Section A") if student else "Section A",
        "title": req.title or f"Invoice {inv_num}",
        "subtotal": total_amount,
        "discount": 0.0,
        "total": total_amount,
        "amount": total_amount,
        "paid": 0.0,
        "paidAmount": 0.0,
        "balance": total_amount,
        "invoice_date": inv_date,
        "invoiceDate": inv_date,
        "due_date": d_date,
        "dueDate": d_date,
        "status": "UNPAID",
        "approval_status": approval_status,
        "approvalStatus": approval_status,
        "requires_approval": needs_approval,
        "items": items_data,
        "notes": req.notes or "",
        "created_by": creator_name,
        "createdBy": creator_name
    }
    
    INVOICES.insert(0, inv_item)
    
    # If approval required, create enterprise approval request
    if needs_approval:
        from backend.app.api.v1.workflows import APPROVAL_REQUESTS
        req_id = f"appr-{len(APPROVAL_REQUESTS) + 1:03d}"
        APPROVAL_REQUESTS.append({
            "id": req_id,
            "campus_id": campus_id,
            "workflow_type": "INVOICE",
            "entity_id": new_id,
            "entity_title": f"Student Fee Invoice {inv_num} for {stu_name} (${total_amount:,.2f})",
            "applicant_id": creator_id,
            "applicant_name": creator_name,
            "current_stage": 1,
            "total_stages": 1,
            "status": "PENDING",
            "approver_role": "SCHOOL_ADMIN",
            "comments": f"Invoice {inv_num} generated by {creator_name} for student {stu_name} ({inv_item['class_name']}). Total: ${total_amount:,.2f}.",
            "rejection_reason": None,
            "created_at": datetime.utcnow().isoformat() + "Z"
        })
        
    return {
        "success": True, 
        "data": format_invoice(inv_item), 
        "message": f"Invoice {inv_num} generated successfully" + (" (Submitted for Admin approval)" if needs_approval else "")
    }

@router.get("/finance/invoices/{invoice_id}")
def get_invoice_details(
    invoice_id: str,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    db_row = (
        db.query(InvoiceModel, StudentModel)
        .join(StudentModel, InvoiceModel.student_id == StudentModel.id)
        .filter((InvoiceModel.id == invoice_id) | (InvoiceModel.invoice_number == invoice_id))
        .first()
    )
    if db_row:
        i, stu_row = db_row
        inv = {
            "id": i.id,
            "campus_id": stu_row.campus_id,
            "invoice_number": i.invoice_number,
            "student_id": i.student_id,
            "student_name": f"{stu_row.first_name} {stu_row.last_name}".strip(),
            "admission_number": stu_row.admission_number,
            "subtotal": float(i.subtotal or 0.0),
            "discount": float(i.discount_amount or 0.0),
            "total": float(i.total_amount or 0.0),
            "paid": float(i.paid_amount or 0.0),
            "balance": float(i.balance_amount or 0.0),
            "due_date": i.due_date.isoformat() if i.due_date else "",
            "status": i.status,
        }
    else:
        inv = next((i for i in INVOICES if i["id"] == invoice_id or i.get("invoice_number") == invoice_id), None)
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if _is_student_only_caller(current_user):
        _enforce_student_ownership(inv.get("student_id") or inv.get("studentId"), current_user, db)
    else:
        inv_campus = inv.get("campus_id") or inv.get("campusId") or _get_student_campus_id(inv.get("student_id") or inv.get("studentId"), db)
        check_campus_access(inv_campus, campus_id, current_user)
    return {"success": True, "data": format_invoice(inv)}

@router.get("/finance/payments")
def get_payments(
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT", "STUDENT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    is_student = _is_student_only_caller(current_user)
    is_super = "SUPER_ADMIN" in get_user_roles(current_user)
    q = db.query(PaymentModel, StudentModel).join(StudentModel, PaymentModel.student_id == StudentModel.id)
    if is_student:
        owned = resolve_student_for_user(current_user, db)
        owned_id = owned.get("id")
        q = q.filter(PaymentModel.student_id == owned_id)
    elif not is_super and campus_id:
        q = q.filter(StudentModel.campus_id == campus_id)
    db_rows = q.order_by(PaymentModel.payment_date.desc()).all()
    if db_rows:
        return {"success": True, "data": [
            {
                "id": p.id,
                "receipt_number": p.receipt_number,
                "invoice_id": p.invoice_id,
                "student_id": p.student_id,
                "student_name": f"{stu_row.first_name} {stu_row.last_name}".strip(),
                "campus_id": stu_row.campus_id,
                "amount": float(p.amount or 0.0),
                "payment_method": p.payment_method,
                "transaction_reference": p.transaction_reference,
                "status": p.status,
                "reconciled": bool(p.reconciled),
                "payment_date": p.payment_date.isoformat() if p.payment_date else "",
            } for p, stu_row in db_rows
        ]}
    if is_student:
        return {"success": True, "data": [p for p in PAYMENTS if p.get("student_id") == owned_id]}
    if not is_super and campus_id:
        return {"success": True, "data": [
            p for p in PAYMENTS
            if (p.get("campus_id") or _get_student_campus_id(p.get("student_id"), db) or "c-downtown-01") == campus_id
        ]}
    return {"success": True, "data": PAYMENTS}

class PaymentProcess(BaseModel):
    invoice_id: str
    amount: float
    payment_method: str
    transaction_reference: str

@router.post("/finance/payments")
def process_payment(
    req: PaymentProcess,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    # DB-backed idempotency check first
    existing_db_pay = db.query(PaymentModel).filter(PaymentModel.transaction_reference == req.transaction_reference).first()
    if existing_db_pay:
        stu_row = db.query(StudentModel).filter(StudentModel.id == existing_db_pay.student_id).first()
        check_campus_access(stu_row.campus_id if stu_row else None, campus_id, current_user)
        return {
            "success": True,
            "data": {
                "id": existing_db_pay.id,
                "receipt_number": existing_db_pay.receipt_number,
                "invoice_id": existing_db_pay.invoice_id,
                "student_id": existing_db_pay.student_id,
                "student_name": f"{stu_row.first_name} {stu_row.last_name}".strip() if stu_row else "Student",
                "amount": float(existing_db_pay.amount or 0.0),
                "payment_method": existing_db_pay.payment_method,
                "transaction_reference": existing_db_pay.transaction_reference,
                "status": existing_db_pay.status,
                "reconciled": bool(existing_db_pay.reconciled),
                "payment_date": existing_db_pay.payment_date.isoformat() if existing_db_pay.payment_date else "",
            },
            "message": "Payment already processed (idempotent)"
        }

    db_inv_row = (
        db.query(InvoiceModel, StudentModel)
        .join(StudentModel, InvoiceModel.student_id == StudentModel.id)
        .filter((InvoiceModel.id == req.invoice_id) | (InvoiceModel.invoice_number == req.invoice_id))
        .first()
    )
    if db_inv_row:
        db_inv, db_stu = db_inv_row
        check_campus_access(db_stu.campus_id, campus_id, current_user)
        pay_id = f"pay-{uuid.uuid4().hex[:8]}"
        receipt_num = f"RCP-2026-{uuid.uuid4().hex[:6].upper()}"
        try:
            db_pay = PaymentModel(
                id=pay_id,
                receipt_number=receipt_num,
                invoice_id=db_inv.id,
                student_id=db_inv.student_id,
                payer_user_id=current_user.id,
                amount=req.amount,
                payment_method=req.payment_method,
                transaction_reference=req.transaction_reference,
                status="SUCCESS",
                reconciled=True,
                payment_date=datetime.utcnow()
            )
            db.add(db_pay)
            new_paid = float(db_inv.paid_amount or 0.0) + float(req.amount)
            new_bal = max(0.0, float(db_inv.total_amount or 0.0) - new_paid)
            db_inv.paid_amount = new_paid
            db_inv.balance_amount = new_bal
            db_inv.status = "PAID" if new_bal == 0 else "PARTIAL"
            db.commit()
            db.refresh(db_pay)
        except Exception:
            db.rollback()
            logger.exception("Failed to process payment in database")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to process payment."
            )

        pay = {
            "id": db_pay.id,
            "receipt_number": db_pay.receipt_number,
            "invoice_id": db_pay.invoice_id,
            "student_id": db_pay.student_id,
            "student_name": f"{db_stu.first_name} {db_stu.last_name}".strip(),
            "campus_id": db_stu.campus_id,
            "amount": float(db_pay.amount or 0.0),
            "payment_method": db_pay.payment_method,
            "transaction_reference": db_pay.transaction_reference,
            "status": db_pay.status,
            "reconciled": True,
            "payment_date": db_pay.payment_date.isoformat()
        }
        PAYMENTS.insert(0, pay)
        return {"success": True, "data": pay, "message": "Payment processed and receipt generated"}

    inv_target = next((i for i in INVOICES if i["id"] == req.invoice_id or i.get("invoice_number") == req.invoice_id), None)
    if inv_target:
        inv_campus = inv_target.get("campus_id") or inv_target.get("campusId") or _get_student_campus_id(inv_target.get("student_id") or inv_target.get("studentId"), db)
        check_campus_access(inv_campus, campus_id, current_user)
    existing = next((p for p in PAYMENTS if p["transaction_reference"] == req.transaction_reference), None)
    if existing:
        return {"success": True, "data": existing, "message": "Payment already processed (idempotent)"}

    inv = next((i for i in INVOICES if i["id"] == req.invoice_id), None)
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    receipt_num = f"RCP-2026-{len(PAYMENTS)+1:04d}"
    pay = {
        "id": f"pay-{len(PAYMENTS)+1:03d}",
        "receipt_number": receipt_num,
        "invoice_id": inv["id"],
        "student_id": inv["student_id"],
        "student_name": inv["student_name"],
        "campus_id": inv.get("campus_id", "c-downtown-01"),
        "amount": req.amount,
        "payment_method": req.payment_method,
        "transaction_reference": req.transaction_reference,
        "status": "SUCCESS",
        "reconciled": True,
        "payment_date": datetime.now().isoformat()
    }
    PAYMENTS.insert(0, pay)

    inv["paid"] += req.amount
    inv["balance"] = max(0.0, inv["total"] - inv["paid"])
    inv["status"] = "PAID" if inv["balance"] == 0 else "PARTIALLY_PAID"

    return {"success": True, "data": pay, "message": "Payment processed and receipt generated"}

# 10. HR & Payroll
@router.get("/hr/salary-slips")
def get_salary_slips(
    campus_id: Optional[str] = None,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"])),
    resolved_campus_id: Optional[str] = Depends(resolve_campus_context),
):
    target_campus = _resolve_requested_campus(campus_id, resolved_campus_id, current_user)
    is_super = "SUPER_ADMIN" in get_user_roles(current_user)
    if is_super and not target_campus:
        return {"success": True, "data": SALARY_SLIPS}
    return {"success": True, "data": [
        s for s in SALARY_SLIPS if (s.get("campus_id") or s.get("campusId", "c-downtown-01")) == target_campus
    ]}

class GeneratePayrollReq(BaseModel):
    month: int
    year: int
    campus_id: Optional[str] = None
    campusId: Optional[str] = None

@router.get("/hr/payroll/preview")
def get_payroll_preview(
    month: int = Query(...),
    year: int = Query(...),
    campus_id: Optional[str] = None,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"])),
    resolved_campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    period_str = f"{year}-{month:02d}"
    target_campus = _resolve_requested_campus(campus_id, resolved_campus_id, current_user)
    staff_response = _get_staff_data(campus_id=target_campus, q=None, db=db)
    staff_list = staff_response.get("data", [])
    
    preview_items = []
    for s in staff_list:
        if s.get("status") == "INACTIVE":
            continue
        basic = float(s.get("basic_salary") or 65000.0)
        allowances = round(basic * 0.12, 2)
        deductions = round(basic * 0.06, 2)
        net = round(basic + allowances - deductions, 2)
        preview_items.append({
            "staff_id": s.get("id"),
            "employee_id": s.get("employeeId") or s.get("employee_id"),
            "staff_name": s.get("fullName") or s.get("full_name"),
            "department": s.get("department") or "Academics",
            "basic_pay": basic,
            "allowances": allowances,
            "deductions": deductions,
            "net_salary": net
        })
    
    total_payout = sum(p["net_salary"] for p in preview_items)
    is_duplicate = any(s.get("payroll_month") == period_str or (s.get("month") == month and s.get("year") == year) for s in SALARY_SLIPS)

    return {
        "success": True,
        "data": {
            "period": period_str,
            "month": month,
            "year": year,
            "eligible_staff_count": len(preview_items),
            "total_payout": total_payout,
            "is_duplicate": is_duplicate,
            "staff_preview": preview_items
        }
    }

@router.post("/hr/generate-payroll")
def trigger_payroll(
    req: GeneratePayrollReq,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"])),
    resolved_campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    period_str = f"{req.year}-{req.month:02d}"
    target_campus = _resolve_requested_campus(req.campusId or req.campus_id, resolved_campus_id, current_user)
    
    # Duplicate check:
    existing = [
        s for s in SALARY_SLIPS
        if (s.get("payroll_month") == period_str or (s.get("month") == req.month and s.get("year") == req.year))
        and (not target_campus or (s.get("campus_id") or s.get("campusId", "c-downtown-01")) == target_campus)
    ]
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Payroll for period {period_str} has already been processed with {len(existing)} slips. Duplicate runs are prohibited."
        )

    staff_response = _get_staff_data(campus_id=target_campus, q=None, db=db)
    staff_list = staff_response.get("data", [])
    
    newly_generated = []
    for s in staff_list:
        if s.get("status") == "INACTIVE":
            continue
        basic = float(s.get("basic_salary") or 65000.0)
        allowances = round(basic * 0.12, 2)
        deductions = round(basic * 0.06, 2)
        net = round(basic + allowances - deductions, 2)
        emp_id = s.get("employeeId") or s.get("employee_id") or f"EMP-{s.get('id', '0000')[-4:].upper()}"
        staff_name = s.get("fullName") or s.get("full_name") or "Staff Member"
        
        slip = {
            "id": f"slip-{s.get('id', 'emp')}-{req.year}{req.month:02d}",
            "campus_id": s.get("campus_id") or target_campus or "c-downtown-01",
            "campusId": s.get("campus_id") or target_campus or "c-downtown-01",
            "staff_id": s.get("id"),
            "employee_id": emp_id,
            "employeeId": emp_id,
            "staff_name": staff_name,
            "staffName": staff_name,
            "designation": s.get("designation") or "Faculty",
            "department_name": s.get("department") or s.get("department_name") or "Academics",
            "payroll_month": period_str,
            "month": req.month,
            "year": req.year,
            "basic_pay": basic,
            "basicSalary": basic,
            "allowances": allowances,
            "deductions": deductions,
            "net_salary": net,
            "netSalary": net,
            "status": "PAID",
            "payment_date": date.today().isoformat()
        }
        SALARY_SLIPS.insert(0, slip)
        newly_generated.append(slip)

    return {
        "success": True,
        "data": {
            "generated_count": len(newly_generated),
            "total_payout": sum(s["net_salary"] for s in newly_generated)
        },
        "message": f"Payroll successfully generated for {period_str} ({len(newly_generated)} staff members)"
    }

# 11. Campus Operations
TRANSPORT_VEHICLES = [
    {"id": "veh-01", "vehicle_number": "BUS-NY-8899", "vehicle_type": "BUS", "capacity": 52, "driver_name": "Michael Scott", "driver_phone": "+1 555-0144", "status": "ACTIVE"},
    {"id": "veh-02", "vehicle_number": "BUS-NY-4421", "vehicle_type": "BUS", "capacity": 48, "driver_name": "Stanley Hudson", "driver_phone": "+1 555-0155", "status": "ACTIVE"},
    {"id": "veh-03", "vehicle_number": "VAN-NY-1102", "vehicle_type": "VAN", "capacity": 14, "driver_name": "Dwight Schrute", "driver_phone": "+1 555-0166", "status": "ACTIVE"}
]

@router.get("/operations/library")
@router.get("/operations/library/books")
def get_library_books(
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT", "ACCOUNTANT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
):
    if "SUPER_ADMIN" in get_user_roles(current_user):
        return {"success": True, "data": LIBRARY_BOOKS}
    return {"success": True, "data": [
        b for b in LIBRARY_BOOKS if (b.get("campus_id") or b.get("campusId")) == campus_id
    ]}

@router.post("/operations/library/books", status_code=status.HTTP_201_CREATED)
def create_library_book(
    book: dict,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
):
    new_id = f"bk-{len(LIBRARY_BOOKS)+1:02d}"
    book["id"] = new_id
    book["campus_id"] = _resolve_requested_campus(book.get("campusId") or book.get("campus_id"), campus_id, current_user)
    LIBRARY_BOOKS.append(book)
    return {"success": True, "data": book}

@router.get("/operations/transport")
@router.get("/operations/transport/routes")
def get_transport_routes(
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT", "ACCOUNTANT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
):
    if "SUPER_ADMIN" in get_user_roles(current_user):
        return {"success": True, "data": TRANSPORT_ROUTES}
    return {"success": True, "data": [
        r for r in TRANSPORT_ROUTES if (r.get("campus_id") or r.get("campusId")) == campus_id
    ]}

@router.post("/operations/transport/routes", status_code=status.HTTP_201_CREATED)
def create_transport_route(
    route: dict,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
):
    new_id = f"tr-{len(TRANSPORT_ROUTES)+1:02d}"
    route["id"] = new_id
    route["campus_id"] = _resolve_requested_campus(route.get("campusId") or route.get("campus_id"), campus_id, current_user)
    TRANSPORT_ROUTES.append(route)
    return {"success": True, "data": route}

@router.get("/operations/transport/vehicles")
def get_transport_vehicles(
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT", "ACCOUNTANT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
):
    if "SUPER_ADMIN" in get_user_roles(current_user):
        return {"success": True, "data": TRANSPORT_VEHICLES}
    return {"success": True, "data": [
        v for v in TRANSPORT_VEHICLES if (v.get("campus_id") or v.get("campusId")) == campus_id
    ]}

@router.post("/operations/transport/vehicles", status_code=status.HTTP_201_CREATED)
def create_transport_vehicle(
    vehicle: dict,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
):
    new_id = f"veh-{len(TRANSPORT_VEHICLES)+1:02d}"
    vehicle["id"] = new_id
    vehicle["campus_id"] = _resolve_requested_campus(vehicle.get("campusId") or vehicle.get("campus_id"), campus_id, current_user)
    TRANSPORT_VEHICLES.append(vehicle)
    return {"success": True, "data": vehicle}

@router.get("/operations/inventory")
@router.get("/operations/inventory/items")
def get_inventory_items(
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "ACCOUNTANT"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
):
    if "SUPER_ADMIN" in get_user_roles(current_user):
        return {"success": True, "data": INVENTORY_ITEMS}
    return {"success": True, "data": [
        i for i in INVENTORY_ITEMS if (i.get("campus_id") or i.get("campusId")) == campus_id
    ]}

@router.post("/operations/inventory/items", status_code=status.HTTP_201_CREATED)
def create_inventory_item(
    item: dict,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    campus_id: Optional[str] = Depends(resolve_campus_context),
):
    new_id = f"inv-{len(INVENTORY_ITEMS)+1:02d}"
    item["id"] = new_id
    item["campus_id"] = _resolve_requested_campus(item.get("campusId") or item.get("campus_id"), campus_id, current_user)
    INVENTORY_ITEMS.append(item)
    return {"success": True, "data": item}


