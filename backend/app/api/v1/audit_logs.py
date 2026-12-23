from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.core.rbac import (
    get_current_user,
    require_roles,
    get_user_roles
)
from backend.app.models.audit import AuditLog
from backend.app.models.user import User
from backend.app.schemas.audit import AuditLogResponse

router = APIRouter(prefix="/audit-logs", tags=["Audit & Security Logs"])

@router.get("", response_model=List[AuditLogResponse])
def get_audit_logs(
    limit: int = 50,
    campus_id: Optional[str] = None,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    db: Session = Depends(get_db)
):
    query = db.query(AuditLog)
    user_roles = get_user_roles(current_user)

    if "SUPER_ADMIN" not in user_roles:
        permitted_campus_ids = {uc.campus_id for uc in current_user.campuses if uc.campus_id}
        if current_user.default_campus_id:
            permitted_campus_ids.add(current_user.default_campus_id)
        if campus_id:
            if campus_id not in permitted_campus_ids:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Access denied: User is not affiliated with campus {campus_id}"
                )
            query = query.filter(AuditLog.campus_id == campus_id)
        else:
            query = query.filter(AuditLog.campus_id.in_(list(permitted_campus_ids)))
    elif campus_id:
        query = query.filter(AuditLog.campus_id == campus_id)

    logs = query.order_by(AuditLog.created_at.desc()).limit(limit).all()
    return logs

