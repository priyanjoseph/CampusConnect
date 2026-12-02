from typing import Optional, Any, Dict
from sqlalchemy.orm import Session
from backend.app.models.audit import AuditLog

def log_audit_event(
    db: Session,
    action: str,
    entity_type: str,
    entity_id: Optional[str] = None,
    user_id: Optional[str] = None,
    campus_id: Optional[str] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
    changes: Optional[Dict[str, Any]] = None
) -> AuditLog:
    log_entry = AuditLog(
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        user_id=user_id,
        campus_id=campus_id,
        ip_address=ip_address,
        user_agent=user_agent,
        changes=changes
    )
    db.add(log_entry)
    db.commit()
    db.refresh(log_entry)
    return log_entry

