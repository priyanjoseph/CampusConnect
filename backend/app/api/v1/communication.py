import uuid
from typing import List, Optional
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, status, Query, Header
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.core.rbac import get_current_user, require_roles, resolve_campus_context, get_user_roles
from backend.app.models.user import User
from backend.app.models.erp import SchoolAnnouncement, DirectMessage

router = APIRouter(prefix="/communication", tags=["Notification & Real-Time Communication"])

class AnnouncementCreate(BaseModel):
    title: str
    content: str
    target_role: str = "ALL"  # ALL, TEACHER, PARENT, STAFF, ALL_STAFF_TEACHERS
    priority: str = "NORMAL"  # NORMAL, IMPORTANT, URGENT
    published_date: Optional[str] = None

class DirectMessageCreate(BaseModel):
    recipient_id: str
    subject: str
    body: str
    student_id: Optional[str] = None

class NotificationItem(BaseModel):
    id: str
    category: str  # ACADEMIC, FINANCE, APPROVAL, SECURITY
    title: str
    message: str
    is_read: bool
    timestamp: str

# Baseline seeds inserted once into MySQL if tables are empty
ANNOUNCEMENTS = [
    {
        "id": "ann-01",
        "campus_id": "c-downtown-01",
        "title": "Annual STEM Science Fair 2026 Registration Open",
        "content": "All students from Grades 8 through 12 are invited to submit their science project briefs before Nov 28.",
        "target_role": "ALL",
        "priority": "IMPORTANT",
        "published_by": "Principal Office",
        "published_date": "2026-11-15"
    },
    {
        "id": "ann-02",
        "campus_id": "c-downtown-01",
        "title": "Parent-Teacher Academic Alignment Conference",
        "content": "Term 1 midterm parent-teacher conferences will be conducted this Friday from 2:00 PM to 6:00 PM.",
        "target_role": "ALL",
        "priority": "NORMAL",
        "published_by": "Academic Coordination",
        "published_date": "2026-11-17"
    },
    {
        "id": "ann-03",
        "campus_id": "c-downtown-01",
        "title": "Severe Weather Advisory & Transport Route Precaution",
        "content": "Morning bus routes will operate on a 15-minute scheduled delay due to heavy fog conditions.",
        "target_role": "ALL",
        "priority": "URGENT",
        "published_by": "Campus Transport Operations",
        "published_date": "2026-11-19"
    }
]

MESSAGES = [
    {
        "id": "msg-01",
        "campus_id": "c-downtown-01",
        "sender_id": "usr-teacher",
        "sender_name": "Dr. Sarah Jenkins",
        "sender_role": "TEACHER",
        "recipient_id": "usr-student",
        "recipient_name": "Aryan Sharma",
        "subject": "Aryan's Math Olympiad Preparation",
        "body": "Hello Aryan, you demonstrated exceptional analytical aptitude in today's physics calculus session. I recommend registering for the Regional Math Olympiad.",
        "student_id": "stu-aryan-01",
        "is_read": False,
        "created_at": "2026-11-18T14:20:00Z"
    }
]

NOTIFICATIONS = [
    {
        "id": "notif-01",
        "category": "ACADEMIC",
        "title": "Grade 10 Midterm Results Published",
        "message": "Official report cards for Mid-Term Examinations 2026 have been generated and published.",
        "is_read": False,
        "timestamp": "2026-11-19T09:00:00Z"
    },
    {
        "id": "notif-02",
        "category": "FINANCE",
        "title": "Tuition Installment Receipt Confirmed",
        "message": "Payment of $1,200.00 for Invoice INV-2026-0001 was settled successfully.",
        "is_read": False,
        "timestamp": "2026-11-19T08:30:00Z"
    },
    {
        "id": "notif-03",
        "category": "APPROVAL",
        "title": "Action Required: Pending Workflow Approvals",
        "message": "You have items awaiting sign-off in the executive approval inbox.",
        "is_read": False,
        "timestamp": "2026-11-19T08:00:00Z"
    }
]

def _ensure_communication_seeded(db: Session):
    if db.query(SchoolAnnouncement).count() == 0:
        for ann in ANNOUNCEMENTS:
            db.add(SchoolAnnouncement(
                id=ann["id"],
                campus_id=ann["campus_id"],
                title=ann["title"],
                content=ann["content"],
                target_role=ann["target_role"],
                priority=ann["priority"],
                published_by=ann["published_by"],
                published_date=date.fromisoformat(ann["published_date"])
            ))
        db.commit()
    if db.query(DirectMessage).count() == 0:
        for msg in MESSAGES:
            db.add(DirectMessage(
                id=msg["id"],
                campus_id=msg["campus_id"],
                sender_id=msg["sender_id"],
                sender_name=msg["sender_name"],
                sender_role=msg["sender_role"],
                recipient_id=msg["recipient_id"],
                recipient_name=msg["recipient_name"],
                subject=msg["subject"],
                body=msg["body"],
                is_read=msg["is_read"],
                student_id=msg.get("student_id")
            ))
        db.commit()

@router.get("/announcements")
def get_announcements(
    target_role: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    campus_id: str = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    """Retrieve persistent school bulletins and announcements filtered by role and active campus."""
    _ensure_communication_seeded(db)
    rows = db.query(SchoolAnnouncement).order_by(SchoolAnnouncement.created_at.desc()).all()
    user_roles = get_user_roles(current_user)
    results = []
    for r in rows:
        if r.campus_id and r.campus_id != campus_id and "SUPER_ADMIN" not in user_roles:
            continue
        t_role = r.target_role or "ALL"
        if (
            t_role == "ALL"
            or "SUPER_ADMIN" in user_roles
            or t_role in user_roles
            or (t_role == "ALL_STAFF_TEACHERS" and any(role in ["TEACHER", "STAFF", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"] for role in user_roles))
            or (t_role == "STAFF" and any(role in ["STAFF", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"] for role in user_roles))
            or (t_role == "TEACHER" and "TEACHER" in user_roles)
        ):
            results.append({
                "id": r.id,
                "campus_id": r.campus_id,
                "title": r.title,
                "content": r.content,
                "target_role": r.target_role,
                "priority": r.priority,
                "published_by": r.published_by,
                "published_date": r.published_date.isoformat() if r.published_date else ""
            })
    return results

@router.post("/announcements", status_code=status.HTTP_201_CREATED)
def publish_announcement(
    payload: AnnouncementCreate,
    current_user: User = Depends(get_current_user),
    campus_id: str = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    """Publish persistent institutional bulletin."""
    user_roles = get_user_roles(current_user)
    if not any(r in ["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"] for r in user_roles):
        raise HTTPException(status_code=403, detail="Only administrative staff can publish announcements.")

    _ensure_communication_seeded(db)
    pub_date = date.fromisoformat(payload.published_date) if payload.published_date else date.today()
    row = SchoolAnnouncement(
        id=f"ann-{uuid.uuid4().hex[:8]}",
        campus_id=campus_id or current_user.default_campus_id or "c-downtown-01",
        title=payload.title,
        content=payload.content,
        target_role=payload.target_role,
        priority=payload.priority,
        published_by=current_user.full_name or "School Administration",
        published_date=pub_date
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {
        "id": row.id,
        "campus_id": row.campus_id,
        "title": row.title,
        "content": row.content,
        "target_role": row.target_role,
        "priority": row.priority,
        "published_by": row.published_by,
        "published_date": row.published_date.isoformat()
    }

@router.get("/messages")
def get_user_messages(
    current_user: User = Depends(get_current_user),
    campus_id: str = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    """Retrieve persistent direct communication threads for the authenticated user."""
    _ensure_communication_seeded(db)
    rows = db.query(DirectMessage).filter(
        (DirectMessage.sender_id == current_user.id) | (DirectMessage.recipient_id == current_user.id)
    ).order_by(DirectMessage.created_at.desc()).all()
    return [
        {
            "id": m.id,
            "campus_id": m.campus_id,
            "sender_id": m.sender_id,
            "sender_name": m.sender_name,
            "sender_role": m.sender_role,
            "recipient_id": m.recipient_id,
            "recipient_name": m.recipient_name,
            "subject": m.subject,
            "body": m.body,
            "student_id": m.student_id,
            "is_read": bool(m.is_read),
            "created_at": m.created_at.isoformat() + "Z" if m.created_at else ""
        }
        for m in rows
    ]

@router.post("/messages", status_code=status.HTTP_201_CREATED)
def send_message(
    payload: DirectMessageCreate,
    current_user: User = Depends(get_current_user),
    campus_id: str = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    """Send and persist direct message."""
    _ensure_communication_seeded(db)
    recipient = db.query(User).filter(User.id == payload.recipient_id).first()
    row = DirectMessage(
        id=f"msg-{uuid.uuid4().hex[:8]}",
        campus_id=campus_id or current_user.default_campus_id or "c-downtown-01",
        sender_id=current_user.id,
        sender_name=current_user.full_name,
        sender_role=get_user_roles(current_user)[0] if get_user_roles(current_user) else "USER",
        recipient_id=payload.recipient_id,
        recipient_name=recipient.full_name if recipient else "Faculty / Member",
        subject=payload.subject,
        body=payload.body,
        student_id=payload.student_id,
        is_read=False
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {
        "id": row.id,
        "campus_id": row.campus_id,
        "sender_id": row.sender_id,
        "sender_name": row.sender_name,
        "sender_role": row.sender_role,
        "recipient_id": row.recipient_id,
        "recipient_name": row.recipient_name,
        "subject": row.subject,
        "body": row.body,
        "student_id": row.student_id,
        "is_read": bool(row.is_read),
        "created_at": row.created_at.isoformat() + "Z"
    }

@router.put("/messages/{message_id}/read")
def mark_message_read(
    message_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mark direct message as read in MySQL."""
    msg = db.query(DirectMessage).filter(DirectMessage.id == message_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")
    user_roles = get_user_roles(current_user)
    if msg.recipient_id != current_user.id and "SUPER_ADMIN" not in user_roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: You can only mark your own received messages as read."
        )
    msg.is_read = True
    db.commit()
    return {"message": "Message marked as read", "id": message_id}

@router.get("/notifications", response_model=List[NotificationItem])
def get_in_app_notifications(current_user: User = Depends(get_current_user)):
    """Retrieve categorized in-app notifications."""
    return NOTIFICATIONS

@router.put("/notifications/{notification_id}/read")
def mark_notification_read(notification_id: str, current_user: User = Depends(get_current_user)):
    """Mark notification item as acknowledged."""
    n = next((item for item in NOTIFICATIONS if item["id"] == notification_id), None)
    if n:
        n["is_read"] = True
    return {"status": "SUCCESS"}
