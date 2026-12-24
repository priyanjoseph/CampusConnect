import uuid
from datetime import datetime, date, time
from sqlalchemy import Column, String, Text, Boolean, Integer, Numeric, Date, DateTime, Time, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

class AcademicYear(Base):
    __tablename__ = "academic_years"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    campus_id = Column(String(36), ForeignKey("campuses.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False)
    code = Column(String(30), nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    is_current = Column(Boolean, default=False, nullable=False)
    status = Column(String(20), default="ACTIVE", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class SchoolClass(Base):
    __tablename__ = "school_classes"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    campus_id = Column(String(36), ForeignKey("campuses.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False)
    code = Column(String(30), nullable=False)
    display_order = Column(Integer, default=1, nullable=False)
    status = Column(String(20), default="ACTIVE", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    sections = relationship("ClassSection", back_populates="school_class", cascade="all, delete-orphan")


class ClassSection(Base):
    __tablename__ = "class_sections"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    class_id = Column(String(36), ForeignKey("school_classes.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(50), nullable=False)
    code = Column(String(30), nullable=False)
    capacity = Column(Integer, default=40, nullable=False)
    class_teacher_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    room_number = Column(String(50), nullable=True)
    status = Column(String(20), default="ACTIVE", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    school_class = relationship("SchoolClass", back_populates="sections")


class AcademicSubject(Base):
    __tablename__ = "academic_subjects"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    campus_id = Column(String(36), ForeignKey("campuses.id", ondelete="CASCADE"), nullable=False)
    department_id = Column(String(36), nullable=True)
    name = Column(String(100), nullable=False)
    code = Column(String(30), nullable=False)
    subject_type = Column(String(30), default="THEORY", nullable=False)
    credit_hours = Column(Numeric(38, 2), nullable=True)
    pass_marks = Column(Numeric(38, 2), nullable=True)
    max_marks = Column(Numeric(38, 2), nullable=True)
    status = Column(String(20), default="ACTIVE", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class Student(Base):
    __tablename__ = "students"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    campus_id = Column(String(36), ForeignKey("campuses.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), unique=True, nullable=True)
    admission_number = Column(String(50), unique=True, nullable=False, index=True)
    roll_number = Column(String(30), nullable=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    date_of_birth = Column(Date, nullable=False)
    gender = Column(String(20), nullable=False)
    blood_group = Column(String(10), nullable=True)
    email = Column(String(120), nullable=True)
    phone = Column(String(30), nullable=True)
    address = Column(Text, nullable=True)
    class_id = Column(String(36), ForeignKey("school_classes.id", ondelete="RESTRICT"), nullable=False)
    section_id = Column(String(36), ForeignKey("class_sections.id", ondelete="RESTRICT"), nullable=False)
    admission_date = Column(Date, default=date.today, nullable=False)
    photo_url = Column(String(255), nullable=True)
    emergency_contact_name = Column(String(100), nullable=True)
    emergency_contact_phone = Column(String(30), nullable=True)
    status = Column(String(20), default="ACTIVE", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class StaffMember(Base):
    __tablename__ = "staff_members"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    campus_id = Column(String(36), ForeignKey("campuses.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="RESTRICT"), unique=True, nullable=False)
    employee_id = Column(String(50), unique=True, nullable=False, index=True)
    designation = Column(String(100), nullable=False)
    staff_type = Column(String(30), default="TEACHING", nullable=False)
    department_id = Column(String(36), nullable=True)
    joining_date = Column(Date, default=date.today, nullable=False)
    qualification = Column(String(200), nullable=True)
    specialization = Column(String(150), nullable=True)
    experience_years = Column(Numeric(38, 2), nullable=True)
    basic_salary = Column(Numeric(38, 2), default=0.00, nullable=False)
    status = Column(String(20), default="ACTIVE", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class Assignment(Base):
    __tablename__ = "assignments"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    section_id = Column(String(36), ForeignKey("class_sections.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(String(36), ForeignKey("academic_subjects.id", ondelete="CASCADE"), nullable=False)
    teacher_user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    max_marks = Column(Numeric(38, 2), default=100.00, nullable=False)
    due_date = Column(DateTime, nullable=False)
    attachment_url = Column(String(255), nullable=True)
    status = Column(String(20), default="PUBLISHED", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    submissions = relationship("AssignmentSubmission", back_populates="assignment", cascade="all, delete-orphan")


class AssignmentSubmission(Base):
    __tablename__ = "assignment_submissions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    assignment_id = Column(String(36), ForeignKey("assignments.id", ondelete="CASCADE"), nullable=False)
    student_id = Column(String(36), ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    submission_date = Column(DateTime, default=datetime.utcnow, nullable=False)
    submission_text = Column(Text, nullable=True)
    file_attachment_url = Column(String(255), nullable=True)
    status = Column(String(30), default="SUBMITTED", nullable=False)
    obtained_marks = Column(Numeric(38, 2), nullable=True)
    teacher_feedback = Column(Text, nullable=True)
    graded_by_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    assignment = relationship("Assignment", back_populates="submissions")


class StudentAttendance(Base):
    __tablename__ = "student_attendances"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    student_id = Column(String(36), ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    section_id = Column(String(36), ForeignKey("class_sections.id", ondelete="CASCADE"), nullable=False)
    attendance_date = Column(Date, default=date.today, nullable=False)
    status = Column(String(20), nullable=False)  # PRESENT, ABSENT, LATE, EXCUSED
    period_number = Column(Integer, nullable=True)
    remarks = Column(String(255), nullable=True)
    recorded_by_user_id = Column(String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class FeeStructure(Base):
    __tablename__ = "fee_structures"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    campus_id = Column(String(36), ForeignKey("campuses.id", ondelete="CASCADE"), nullable=False)
    academic_year_id = Column(String(36), ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False)
    class_id = Column(String(36), ForeignKey("school_classes.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(150), nullable=False)
    total_amount = Column(Numeric(38, 2), nullable=False)
    due_date = Column(Date, nullable=False)
    status = Column(String(20), default="ACTIVE", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    invoice_number = Column(String(50), unique=True, nullable=False, index=True)
    student_id = Column(String(36), ForeignKey("students.id", ondelete="RESTRICT"), nullable=False)
    fee_structure_id = Column(String(36), ForeignKey("fee_structures.id", ondelete="RESTRICT"), nullable=False)
    subtotal = Column(Numeric(38, 2), nullable=False)
    discount_amount = Column(Numeric(38, 2), default=0.00, nullable=False)
    late_fee = Column(Numeric(38, 2), default=0.00, nullable=False)
    total_amount = Column(Numeric(38, 2), nullable=False)
    paid_amount = Column(Numeric(38, 2), default=0.00, nullable=False)
    balance_amount = Column(Numeric(38, 2), nullable=False)
    due_date = Column(Date, nullable=False)
    status = Column(String(30), default="PENDING", nullable=False)  # PENDING, PAID, PARTIAL, OVERDUE, CANCELLED
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class Payment(Base):
    __tablename__ = "payments"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    receipt_number = Column(String(50), unique=True, nullable=False, index=True)
    invoice_id = Column(String(36), ForeignKey("invoices.id", ondelete="RESTRICT"), nullable=False)
    student_id = Column(String(36), ForeignKey("students.id", ondelete="RESTRICT"), nullable=False)
    payer_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    amount = Column(Numeric(38, 2), nullable=False)
    payment_method = Column(String(50), default="ONLINE_CARD", nullable=False)
    transaction_reference = Column(String(100), unique=True, nullable=False)
    status = Column(String(30), default="SUCCESS", nullable=False)
    reconciled = Column(Boolean, default=True, nullable=False)
    payment_date = Column(DateTime, default=datetime.utcnow, nullable=False)


class Timetable(Base):
    __tablename__ = "timetables"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    campus_id = Column(String(36), ForeignKey("campuses.id", ondelete="CASCADE"), nullable=False)
    academic_year_id = Column(String(36), ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False)
    term_id = Column(String(36), nullable=True)
    title = Column(String(150), nullable=False)
    is_published = Column(Boolean, default=False, nullable=False)
    version = Column(Integer, default=1, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    slots = relationship("TimetableSlot", back_populates="timetable", cascade="all, delete-orphan")


class TimetableSlot(Base):
    __tablename__ = "timetable_slots"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    timetable_id = Column(String(36), ForeignKey("timetables.id", ondelete="CASCADE"), nullable=False)
    section_id = Column(String(36), ForeignKey("class_sections.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(String(36), ForeignKey("academic_subjects.id", ondelete="CASCADE"), nullable=False)
    teacher_user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    room_id = Column(String(36), nullable=True)
    day_of_week = Column(String(15), nullable=False)
    period_number = Column(Integer, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    timetable = relationship("Timetable", back_populates="slots")


class Examination(Base):
    __tablename__ = "examinations"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    campus_id = Column(String(36), ForeignKey("campuses.id", ondelete="CASCADE"), nullable=False)
    academic_year_id = Column(String(36), ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(150), nullable=False)
    code = Column(String(50), nullable=False)
    exam_type = Column(String(50), default="TERM_END", nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    is_published = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class ApprovalRequest(Base):
    __tablename__ = "approval_requests"

    id = Column(String(255), primary_key=True, default=lambda: str(uuid.uuid4()))
    campus_id = Column(String(36), nullable=False, index=True)
    workflow_type = Column(String(255), nullable=False, index=True)
    entity_id = Column(String(255), nullable=False)
    entity_title = Column(String(255), nullable=False)
    applicant_id = Column(String(255), nullable=False)
    applicant_name = Column(String(255), nullable=False)
    current_stage = Column(Integer, default=1, nullable=False)
    total_stages = Column(Integer, default=1, nullable=False)
    status = Column(String(255), default="PENDING", nullable=False)
    approver_role = Column(String(255), nullable=False)
    assigned_approver_id = Column(String(255), nullable=True)
    rejection_reason = Column(String(255), nullable=True)
    comments = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class SchoolAnnouncement(Base):
    __tablename__ = "school_announcements"

    id = Column(String(255), primary_key=True, default=lambda: str(uuid.uuid4()))
    campus_id = Column(String(36), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    target_role = Column(String(255), default="ALL", nullable=False)
    priority = Column(String(255), default="NORMAL", nullable=False)
    published_by = Column(String(255), nullable=False)
    published_date = Column(Date, default=date.today, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class DirectMessage(Base):
    __tablename__ = "direct_messages"

    id = Column(String(255), primary_key=True, default=lambda: str(uuid.uuid4()))
    campus_id = Column(String(36), nullable=False, index=True)
    sender_id = Column(String(255), nullable=False)
    sender_name = Column(String(255), nullable=False)
    sender_role = Column(String(255), nullable=False)
    recipient_id = Column(String(255), nullable=False, index=True)
    recipient_name = Column(String(255), nullable=False)
    subject = Column(String(255), nullable=False)
    body = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    student_id = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
