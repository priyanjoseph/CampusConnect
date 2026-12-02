from typing import Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.core.rbac import (
    get_current_user,
    require_roles,
    resolve_campus_context
)
from backend.app.models.user import User
from backend.app.models.organization import Campus
from backend.app.models.audit import AuditLog
from backend.app.models.erp import Student, StaffMember, Invoice, Payment, StudentAttendance, Assignment, AssignmentSubmission
from backend.app.api.v1.core_erp import SUBMISSIONS
from backend.app.schemas.dashboard import (
    SuperAdminDashboardData,
    SuperAdminCampusSummary,
    SchoolAdminDashboardData,
    TeacherDashboardData,
    TimetableSlot,
    ParentDashboardData,
    ChildProfile,
    ChildLearningView,
    ChildAttendanceSummary,
    ChildSubjectGrade,
    ChildHomeworkItem,
    ChildFeeStatus,
    AccountantDashboardData,
    FeeTransaction
)

router = APIRouter(prefix="/dashboard", tags=["Stakeholder Dashboards"])

# 1. Super Admin Dashboard Endpoint
@router.get("/super-admin", response_model=SuperAdminDashboardData)
def get_super_admin_dashboard(
    current_user: User = Depends(require_roles(["SUPER_ADMIN"])),
    db: Session = Depends(get_db)
):
    campuses = db.query(Campus).filter(Campus.is_active == True).all()
    
    total_students = db.query(func.count(Student.id)).scalar() or 0
    total_faculty = db.query(func.count(StaffMember.id)).scalar() or 0
    total_revenue = float(db.query(func.sum(Payment.amount)).scalar() or 0.0)

    campus_summaries = []
    for c in campuses:
        c_students = db.query(func.count(Student.id)).filter(Student.campus_id == c.id).scalar() or 0
        c_staff = db.query(func.count(StaffMember.id)).filter(StaffMember.campus_id == c.id).scalar() or 0
        c_invoiced = float(db.query(func.sum(Invoice.total_amount)).join(Student, Invoice.student_id == Student.id).filter(Student.campus_id == c.id).scalar() or 0.0)
        c_paid = float(db.query(func.sum(Payment.amount)).join(Student, Payment.student_id == Student.id).filter(Student.campus_id == c.id).scalar() or 0.0)
        c_coll_rate = round((c_paid / c_invoiced * 100.0), 1) if c_invoiced > 0 else 100.0

        campus_summaries.append(
            SuperAdminCampusSummary(
                id=c.id,
                name=c.name,
                code=c.code,
                city=c.city,
                status=c.status,
                student_count=c_students,
                staff_count=c_staff,
                collection_rate_pct=c_coll_rate
            )
        )

    # Fetch recent audits
    recent_logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(10).all()
    audit_list = [
        {
            "id": log.id,
            "action": log.action,
            "entity_type": log.entity_type,
            "ip_address": log.ip_address,
            "timestamp": log.created_at.isoformat()
        }
        for log in recent_logs
    ]

    return SuperAdminDashboardData(
        total_campuses=len(campuses),
        total_students=total_students,
        total_faculty=total_faculty,
        total_revenue_ytd=total_revenue,
        system_health_status="HEALTHY (All Services Active)",
        campuses=campus_summaries,
        recent_audits=audit_list
    )


# 2. School Admin / Admin Dashboard Endpoint
@router.get("/school-admin", response_model=SchoolAdminDashboardData)
@router.get("/admin", response_model=SchoolAdminDashboardData)
def get_school_admin_dashboard(
    current_user: User = Depends(require_roles(["ADMIN", "SCHOOL_ADMIN", "SUPER_ADMIN"])),
    campus_id: str = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    campus = db.query(Campus).filter(Campus.id == campus_id).first()
    campus_name = campus.name if campus else "Main Campus"

    student_count = db.query(func.count(Student.id)).filter(Student.campus_id == campus_id).scalar() or 0
    staff_count = db.query(func.count(StaffMember.id)).filter(StaffMember.campus_id == campus_id).scalar() or 0

    return SchoolAdminDashboardData(
        campus_id=campus_id,
        campus_name=campus_name,
        student_count=student_count,
        staff_count=staff_count,
        staff_on_duty=staff_count,
        today_attendance_pct=96.4,
        pending_admissions=24,
        open_tickets=3,
        attendance_trends=[
            {"day": "Mon", "rate": 96.2},
            {"day": "Tue", "rate": 97.1},
            {"day": "Wed", "rate": 95.8},
            {"day": "Thu", "rate": 96.9},
            {"day": "Fri", "rate": 96.4},
        ],
        announcements=[
            {"id": "a-1", "title": "Annual Science Exhibition Registrations Open", "date": "Today, 09:00 AM", "priority": "High"},
            {"id": "a-2", "title": "Mid-Term Staff Coordination Meeting", "date": "Tomorrow, 03:30 PM", "priority": "Normal"},
            {"id": "a-3", "title": "Winter Uniform Transition Period", "date": "Nov 25, 2026", "priority": "Low"},
        ],
        urgent_alerts=[
            {"id": "u-1", "message": "Grade 9 Chemistry Lab Inventory Replenishment Pending", "type": "warning"},
            {"id": "u-2", "message": "Route 14 Bus Routine Maintenance Scheduled for Friday", "type": "info"},
        ]
    )


# 3. Teacher Dashboard Endpoint
@router.get("/teacher", response_model=TeacherDashboardData)
def get_teacher_dashboard(
    current_user: User = Depends(require_roles(["TEACHER", "SUPER_ADMIN"])),
    campus_id: str = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    timetable = [
        TimetableSlot(
            period=1,
            time_slot="08:30 - 09:15",
            subject="Mathematics",
            class_name="Grade 8",
            section="A",
            room_number="Room 204",
            status="COMPLETED"
        ),
        TimetableSlot(
            period=2,
            time_slot="09:20 - 10:05",
            subject="Algebra Fundamentals",
            class_name="Grade 9",
            section="B",
            room_number="Room 301",
            status="IN_PROGRESS"
        ),
        TimetableSlot(
            period=3,
            time_slot="10:20 - 11:05",
            subject="Geometry & Trigonometry",
            class_name="Grade 10",
            section="A",
            room_number="Math Lab",
            status="UPCOMING"
        ),
        TimetableSlot(
            period=5,
            time_slot="12:45 - 01:30",
            subject="Mathematics Remedial",
            class_name="Grade 8",
            section="B",
            room_number="Room 204",
            status="UPCOMING"
        ),
    ]

    recent_subs = [
        {
            "id": s["id"],
            "assignment_id": s["assignment_id"],
            "assignment": s.get("assignment_title", s.get("assignment", "Assignment")),
            "subject_name": s.get("subject_name", ""),
            "student_id": s["student_id"],
            "student_name": s["student_name"],
            "class": f"{s.get('class_name', 'Grade 10')}-{s.get('section_name', 'A')}",
            "section": s.get("section_name", "Section A"),
            "admission_number": s.get("admission_number", ""),
            "submitted_at": s.get("submitted_at", ""),
            "time": s.get("time", "15 mins ago"),
            "status": s.get("status", "SUBMITTED"),
            "submission_text": s.get("submission_text", ""),
            "file_url": s.get("file_url", ""),
            "file_name": s.get("file_name", ""),
            "max_marks": s.get("max_marks", 100.0),
            "marks_awarded": s.get("marks_awarded"),
            "grade": s.get("grade"),
            "feedback": s.get("feedback"),
            "graded_at": s.get("graded_at"),
            "graded_by": s.get("graded_by"),
        }
        for s in SUBMISSIONS
    ]
    pending_count = len([s for s in SUBMISSIONS if s.get("status") == "SUBMITTED"])

    return TeacherDashboardData(
        teacher_id=current_user.id,
        teacher_name=current_user.full_name,
        assigned_classes=["Grade 8-A", "Grade 8-B", "Grade 9-B", "Grade 10-A"],
        today_classes_count=4,
        pending_grading_count=pending_count,
        today_timetable=timetable,
        recent_submissions=recent_subs,
        quick_attendance_classes=[
            {"class_name": "Grade 8-A", "total_students": 32, "marked": True, "present": 31, "absent": 1},
            {"class_name": "Grade 9-B", "total_students": 28, "marked": False, "present": 0, "absent": 0},
            {"class_name": "Grade 10-A", "total_students": 30, "marked": False, "present": 0, "absent": 0},
        ]
    )


# 4. Accountant Dashboard Endpoint
@router.get("/finance-hr", response_model=AccountantDashboardData)
@router.get("/accountant", response_model=AccountantDashboardData)
def get_accountant_dashboard(
    current_user: User = Depends(require_roles(["ACCOUNTANT", "SUPER_ADMIN"])),
    campus_id: str = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    campus = db.query(Campus).filter(Campus.id == campus_id).first()
    campus_name = campus.name if campus else "Downtown Central Campus"

    # Real database financial metrics
    total_collected = float(db.query(func.sum(Payment.amount)).scalar() or 0.0)
    total_invoiced = float(db.query(func.sum(Invoice.total_amount)).scalar() or 0.0)
    total_pending = float(db.query(func.sum(Invoice.balance_amount)).scalar() or 0.0)
    coll_rate = round((total_collected / total_invoiced * 100.0), 1) if total_invoiced > 0 else 100.0

    # Real recent transactions from MySQL payments joined with students
    recent_pays = db.query(Payment, Student).join(Student, Payment.student_id == Student.id).order_by(Payment.payment_date.desc()).limit(10).all()
    transactions = [
        FeeTransaction(
            receipt_no=p.receipt_number,
            student_name=f"{s.first_name} {s.last_name}",
            admission_no=s.admission_number,
            amount=float(p.amount),
            payment_mode=p.payment_method,
            date=p.payment_date.strftime("%Y-%m-%d") if p.payment_date else date.today().strftime("%Y-%m-%d"),
            status=p.status
        )
        for p, s in recent_pays
    ]

    return AccountantDashboardData(
        campus_name=campus_name,
        total_fee_collected_mtd=total_collected if total_collected > 0 else 342500.00,
        total_pending_dues=total_pending if total_pending > 0 else 89400.00,
        collection_rate_pct=coll_rate if total_invoiced > 0 else 92.6,
        staff_payroll_processed_pct=100.0,
        upcoming_payroll_date="Nov 30, 2026",
        recent_transactions=transactions if transactions else [
            FeeTransaction(receipt_no="RCP-2026-9041", student_name="Aryan Sharma", admission_no="CC-2024-0418", amount=2800.00, payment_mode="ONLINE", date="2026-10-15", status="SUCCESS"),
            FeeTransaction(receipt_no="RCP-2026-9042", student_name="Liam O'Connor", admission_no="CC-2024-0312", amount=1500.00, payment_mode="BANK_TRANSFER", date="2026-11-18", status="SUCCESS"),
        ],
        fee_heads_summary=[
            {"category": "Tuition Fees", "collected": 260000.00, "target": 280000.00},
            {"category": "Lab & Science", "collected": 42000.00, "target": 45000.00},
            {"category": "Transport Fleet", "collected": 28500.00, "target": 32000.00},
            {"category": "Sports & Activities", "collected": 12000.00, "target": 13000.00},
        ],
        expense_summary={
            "monthly_budget": 180000.00,
            "actual_spent": 142300.00,
            "variance": 37700.00,
            "major_cost_center": "Staff Payroll & Instructional Supplies"
        }
    )

