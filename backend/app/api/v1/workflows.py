import uuid
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query, Header
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.core.rbac import get_current_user, require_roles, resolve_campus_context, get_user_roles
from backend.app.core.audit import log_audit_event
from backend.app.models.user import User
from backend.app.models.erp import ApprovalRequest, Invoice as InvoiceModel

router = APIRouter(prefix="/workflows", tags=["Enterprise Workflow & Approvals Engine"])

class ApprovalRequestCreate(BaseModel):
    workflow_type: str  # ADMISSION, LEAVE, CONCESSION, REFUND, EXPENSE, PAYROLL, RESULT
    entity_id: str
    entity_title: str
    approver_role: str = "ADMIN"
    comments: Optional[str] = None

class ApprovalAction(BaseModel):
    action: str  # APPROVE, REJECT, ESCALATE
    comments: Optional[str] = None
    rejection_reason: Optional[str] = None

class ApprovalResponse(BaseModel):
    id: str
    campus_id: str
    workflow_type: str
    entity_id: str
    entity_title: str
    applicant_id: str
    applicant_name: str
    current_stage: int
    total_stages: int
    status: str
    approver_role: str
    comments: Optional[str] = None
    rejection_reason: Optional[str] = None
    created_at: str
    approver_id: Optional[str] = None
    approver_name: Optional[str] = None
    decided_at: Optional[str] = None
    approval_timestamp: Optional[str] = None
    rejection_timestamp: Optional[str] = None

# Baseline demo approvals seeded once into MySQL if empty
APPROVAL_REQUESTS = [
    {
        "id": "appr-001",
        "campus_id": "c-downtown-01",
        "workflow_type": "ADMISSION",
        "entity_id": "app-02",
        "entity_title": "Admission Application for Devin Rios (Grade 10)",
        "applicant_id": "usr-admin-08",
        "applicant_name": "Admissions Officer",
        "current_stage": 1,
        "total_stages": 2,
        "status": "PENDING",
        "approver_role": "SCHOOL_ADMIN",
        "comments": "All prior academic transcripts verified. Recommending acceptance.",
        "rejection_reason": None,
        "created_at": "2026-11-18T09:30:00Z"
    },
    {
        "id": "appr-002",
        "campus_id": "c-downtown-01",
        "workflow_type": "CONCESSION",
        "entity_id": "stu-aryan-01",
        "entity_title": "Merit Scholarship Fee Concession (15%) for Aryan Sharma",
        "applicant_id": "usr-teacher-03",
        "applicant_name": "Dr. Sarah Jenkins",
        "current_stage": 1,
        "total_stages": 2,
        "status": "PENDING",
        "approver_role": "ADMIN",
        "comments": "Top 1% score in Regional Science Olympiad.",
        "rejection_reason": None,
        "created_at": "2026-11-18T11:15:00Z"
    },
    {
        "id": "appr-003",
        "campus_id": "c-downtown-01",
        "workflow_type": "LEAVE",
        "entity_id": "lv-student-01",
        "entity_title": "Medical Leave Request (3 Days) - Student Aryan Sharma",
        "applicant_id": "usr-student-06",
        "applicant_name": "Aryan Sharma",
        "current_stage": 1,
        "total_stages": 1,
        "status": "PENDING",
        "approver_role": "SCHOOL_ADMIN",
        "comments": "Severe seasonal viral flu. Doctor prescription attached.",
        "rejection_reason": None,
        "created_at": "2026-11-19T08:00:00Z"
    },
    {
        "id": "appr-004",
        "campus_id": "c-downtown-01",
        "workflow_type": "EXPENSE",
        "entity_id": "exp-01",
        "entity_title": "Physics Laboratory Equipment Reorder ($1,450.00)",
        "applicant_id": "usr-teacher-03",
        "applicant_name": "Dr. Sarah Jenkins",
        "current_stage": 1,
        "total_stages": 2,
        "status": "PENDING",
        "approver_role": "ACCOUNTANT",
        "comments": "Replacement of damaged optical benches and prisms for Grade 10 lab.",
        "rejection_reason": None,
        "created_at": "2026-11-19T10:20:00Z"
    }
]

def _ensure_approvals_seeded(db: Session):
    if db.query(ApprovalRequest).count() == 0:
        for item in APPROVAL_REQUESTS:
            db.add(ApprovalRequest(
                id=item["id"],
                campus_id=item["campus_id"],
                workflow_type=item["workflow_type"],
                entity_id=item["entity_id"],
                entity_title=item["entity_title"],
                applicant_id=item["applicant_id"],
                applicant_name=item["applicant_name"],
                current_stage=item["current_stage"],
                total_stages=item["total_stages"],
                status=item["status"],
                approver_role=item["approver_role"],
                comments=item.get("comments"),
                rejection_reason=item.get("rejection_reason")
            ))
        db.commit()

def _to_approval_dict(row: ApprovalRequest) -> dict:
    created = row.created_at.isoformat() + "Z" if row.created_at else datetime.utcnow().isoformat() + "Z"
    decided = row.updated_at.isoformat() + "Z" if row.status in ["APPROVED", "REJECTED"] and row.updated_at else None
    return {
        "id": row.id,
        "campus_id": row.campus_id,
        "workflow_type": row.workflow_type,
        "entity_id": row.entity_id,
        "entity_title": row.entity_title,
        "applicant_id": row.applicant_id,
        "applicant_name": row.applicant_name,
        "current_stage": row.current_stage,
        "total_stages": row.total_stages,
        "status": row.status,
        "approver_role": row.approver_role,
        "comments": row.comments,
        "rejection_reason": row.rejection_reason,
        "created_at": created,
        "approver_id": row.assigned_approver_id,
        "approver_name": None,
        "decided_at": decided,
        "approval_timestamp": decided if row.status == "APPROVED" else None,
        "rejection_timestamp": decided if row.status == "REJECTED" else None,
    }

@router.get("", response_model=List[ApprovalResponse])
@router.get("/requests", response_model=List[ApprovalResponse])
@router.get("/pending", response_model=List[ApprovalResponse])
def get_pending_approvals(
    workflow_type: Optional[str] = None,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    campus_id: str = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    """Retrieve persistent approval items filtered by campus and user's role authorization."""
    _ensure_approvals_seeded(db)
    rows = db.query(ApprovalRequest).order_by(ApprovalRequest.created_at.desc()).all()

    results = []
    user_roles = get_user_roles(current_user)
    is_accountant_only = "ACCOUNTANT" in user_roles and "SUPER_ADMIN" not in user_roles and "SCHOOL_ADMIN" not in user_roles and "ADMIN" not in user_roles
    FINANCIAL_WORKFLOWS = ["INVOICE", "CONCESSION", "REFUND", "EXPENSE", "PAYROLL", "FINANCIAL"]

    for row in rows:
        req = _to_approval_dict(row)
        if req["campus_id"] != campus_id and "SUPER_ADMIN" not in user_roles:
            continue

        if is_accountant_only and req["workflow_type"] not in FINANCIAL_WORKFLOWS:
            continue

        if workflow_type and req["workflow_type"] != workflow_type:
            continue

        role_allowed = False
        if "SUPER_ADMIN" in user_roles:
            role_allowed = True
        elif ("SCHOOL_ADMIN" in user_roles or "ADMIN" in user_roles) and req["approver_role"] in ["SCHOOL_ADMIN", "ADMIN", "PRINCIPAL"]:
            role_allowed = True
        elif is_accountant_only and req["workflow_type"] in FINANCIAL_WORKFLOWS:
            role_allowed = True
        elif "ACCOUNTANT" in user_roles and req["approver_role"] in ["ACCOUNTANT"]:
            role_allowed = True
        elif "TEACHER" in user_roles and req["approver_role"] in ["TEACHER"]:
            role_allowed = True

        if role_allowed:
            if status and status.upper() != "ALL":
                if req["status"] == status.upper():
                    results.append(req)
            else:
                results.append(req)

    return results

@router.post("/submit", response_model=ApprovalResponse, status_code=status.HTTP_201_CREATED)
def submit_approval_request(
    payload: ApprovalRequestCreate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT", "TEACHER"])),
    campus_id: str = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    """Submit a new business action into the persistent MySQL approval workflow."""
    _ensure_approvals_seeded(db)
    req_id = f"appr-{uuid.uuid4().hex[:8]}"
    row = ApprovalRequest(
        id=req_id,
        campus_id=campus_id or current_user.default_campus_id or "c-downtown-01",
        workflow_type=payload.workflow_type,
        entity_id=payload.entity_id,
        entity_title=payload.entity_title,
        applicant_id=current_user.id,
        applicant_name=current_user.full_name,
        current_stage=1,
        total_stages=2 if payload.workflow_type in ["EXPENSE", "CONCESSION"] else 1,
        status="PENDING",
        approver_role=payload.approver_role,
        comments=payload.comments,
        rejection_reason=None
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _to_approval_dict(row)

@router.post("/{approval_id}/action", response_model=ApprovalResponse)
def execute_approval_action(
    approval_id: str,
    action_data: ApprovalAction,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT", "TEACHER"])),
    campus_id: str = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    """Execute approval or rejection with separation of duties enforcement in MySQL."""
    _ensure_approvals_seeded(db)
    target = db.query(ApprovalRequest).filter(ApprovalRequest.id == approval_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="Approval request not found")

    user_roles = get_user_roles(current_user)
    if "SUPER_ADMIN" not in user_roles and target.campus_id != campus_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: Approval request belongs to another campus."
        )
    is_accountant_only = "ACCOUNTANT" in user_roles and "SUPER_ADMIN" not in user_roles and "SCHOOL_ADMIN" not in user_roles and "ADMIN" not in user_roles
    is_teacher_only = "TEACHER" in user_roles and not any(r in user_roles for r in ["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"])

    # Separation of duties: Applicant cannot approve their own request
    if target.applicant_id == current_user.id and "SUPER_ADMIN" not in user_roles:
        raise HTTPException(
            status_code=403,
            detail="Separation of duties violation: You cannot approve a request submitted by yourself."
        )

    if is_teacher_only and target.approver_role != "TEACHER":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Teachers are not authorized to decide administrative or financial approvals."
        )

    if is_accountant_only and target.approver_role in ["SCHOOL_ADMIN", "ADMIN", "PRINCIPAL", "SUPER_ADMIN"]:
        raise HTTPException(
            status_code=403,
            detail="Accountants are not authorized to approve requests assigned to School Admin or Principal."
        )

    if target.status in ["APPROVED", "REJECTED"]:
        raise HTTPException(status_code=400, detail="This request has already been decided.")

    action_upper = action_data.action.upper()
    now_iso = datetime.utcnow().isoformat() + "Z"

    if action_upper in ["APPROVE", "APPROVED"]:
        if target.current_stage < target.total_stages:
            target.current_stage += 1
            target.comments = f"Stage 1 approved by {current_user.full_name}. Forwarded to final sign-off."[:255]
        else:
            target.status = "APPROVED"
            role_desc = user_roles[0] if user_roles else "ADMIN"
            target.comments = (action_data.comments or f"Approved by {current_user.full_name} ({role_desc})")[:255]
            target.assigned_approver_id = current_user.id

        db.commit()
        db.refresh(target)

        log_audit_event(
            db=db,
            action="WORKFLOW_APPROVED",
            entity_type="WORKFLOW",
            entity_id=approval_id,
            user_id=current_user.id,
            campus_id=campus_id,
            changes={"status": target.status, "stage": target.current_stage}
        )

        if target.workflow_type == "INVOICE":
            try:
                inv_db = db.query(InvoiceModel).filter(
                    (InvoiceModel.id == target.entity_id) | (InvoiceModel.invoice_number == target.entity_id)
                ).first()
                if inv_db:
                    inv_db.status = "PENDING"
                    db.commit()
            except Exception:
                db.rollback()

    elif action_upper in ["REJECT", "REJECTED"]:
        if not action_data.rejection_reason:
            raise HTTPException(status_code=400, detail="Rejection reason is mandatory when declining an approval request.")
        target.status = "REJECTED"
        target.rejection_reason = action_data.rejection_reason[:255]
        target.comments = (action_data.comments or "")[:255] if action_data.comments else None
        target.assigned_approver_id = current_user.id
        db.commit()
        db.refresh(target)

        log_audit_event(
            db=db,
            action="WORKFLOW_REJECTED",
            entity_type="WORKFLOW",
            entity_id=approval_id,
            user_id=current_user.id,
            campus_id=campus_id,
            changes={"status": "REJECTED", "reason": action_data.rejection_reason}
        )

    elif action_upper == "ESCALATE":
        target.status = "ESCALATED"
        target.approver_role = "SUPER_ADMIN"
        target.comments = f"Escalated to Executive Board by {current_user.full_name}."[:255]
        db.commit()
        db.refresh(target)
    else:
        raise HTTPException(status_code=400, detail="Invalid action. Allowed: APPROVE, REJECT, ESCALATE")

    resp = _to_approval_dict(target)
    resp["approver_name"] = current_user.full_name
    if target.status == "APPROVED":
        resp["approval_timestamp"] = now_iso
        resp["decided_at"] = now_iso
    elif target.status == "REJECTED":
        resp["rejection_timestamp"] = now_iso
        resp["decided_at"] = now_iso
    return resp
