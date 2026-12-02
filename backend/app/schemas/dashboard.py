from typing import List, Optional, Any, Dict
from pydantic import BaseModel

# 1. Super Admin Dashboard
class SuperAdminCampusSummary(BaseModel):
    id: str
    name: str
    code: str
    city: str
    status: str
    student_count: int
    staff_count: int
    collection_rate_pct: float

class SuperAdminDashboardData(BaseModel):
    total_campuses: int
    total_students: int
    total_faculty: int
    total_revenue_ytd: float
    system_health_status: str
    campuses: List[SuperAdminCampusSummary]
    recent_audits: List[Dict[str, Any]]

# 2. School Admin Dashboard
class SchoolAdminDashboardData(BaseModel):
    campus_id: str
    campus_name: str
    student_count: int
    staff_count: int
    staff_on_duty: int
    today_attendance_pct: float
    pending_admissions: int
    open_tickets: int
    attendance_trends: List[Dict[str, Any]]
    announcements: List[Dict[str, Any]]
    urgent_alerts: List[Dict[str, Any]]

# 3. Teacher Dashboard
class TimetableSlot(BaseModel):
    period: int
    time_slot: str
    subject: str
    class_name: str
    section: str
    room_number: str
    status: str  # COMPLETED, IN_PROGRESS, UPCOMING

class TeacherDashboardData(BaseModel):
    teacher_id: str
    teacher_name: str
    assigned_classes: List[str]
    today_classes_count: int
    pending_grading_count: int
    today_timetable: List[TimetableSlot]
    recent_submissions: List[Dict[str, Any]]
    quick_attendance_classes: List[Dict[str, Any]]

# 4. Parent Portal (CRITICAL: EMBEDDED CHILD LEARNING VIEW)
class ChildProfile(BaseModel):
    id: str
    full_name: str
    admission_number: str
    grade_level: str
    section: str
    roll_number: int
    attendance_pct: float
    avatar_color: str

class ChildAttendanceSummary(BaseModel):
    overall_percentage: float
    total_working_days: int
    present_days: int
    absent_days: int
    late_days: int
    recent_history: List[Dict[str, Any]]

class ChildSubjectGrade(BaseModel):
    subject: str
    score: float
    max_score: float
    grade: str
    trend: str  # UP, STABLE, DOWN
    teacher_comment: str

class ChildHomeworkItem(BaseModel):
    id: str
    title: str
    subject: str
    due_date: str
    status: str  # SUBMITTED, PENDING, GRADED
    grade: Optional[str] = None

class ChildFeeStatus(BaseModel):
    total_annual_fee: float
    paid_amount: float
    pending_amount: float
    next_installment_due: str
    next_installment_amount: float
    invoices: List[Dict[str, Any]]

class ChildLearningView(BaseModel):
    child_id: str
    child_name: str
    attendance: ChildAttendanceSummary
    today_schedule: List[TimetableSlot]
    academics: List[ChildSubjectGrade]
    homework: List[ChildHomeworkItem]
    fees: ChildFeeStatus
    teacher_remarks: List[Dict[str, Any]]

class ParentDashboardData(BaseModel):
    parent_id: str
    parent_name: str
    children: List[ChildProfile]
    selected_child_id: str
    child_view: ChildLearningView
    school_announcements: List[Dict[str, Any]]

# 5. Accountant / HR Dashboard
class FeeTransaction(BaseModel):
    receipt_no: str
    student_name: str
    admission_no: str
    amount: float
    payment_mode: str  # ONLINE, CASH, CHEQUE, BANK_TRANSFER
    date: str
    status: str

class AccountantDashboardData(BaseModel):
    campus_name: str
    total_fee_collected_mtd: float
    total_pending_dues: float
    collection_rate_pct: float
    staff_payroll_processed_pct: float
    upcoming_payroll_date: str
    recent_transactions: List[FeeTransaction]
    fee_heads_summary: List[Dict[str, Any]]
    expense_summary: Dict[str, Any]

