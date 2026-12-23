import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.core.rbac import (
    get_current_user,
    require_roles,
    get_user_roles
)
from backend.app.core.audit import log_audit_event
from backend.app.models.organization import Campus, Organization
from backend.app.models.user import User
from backend.app.schemas.campus import (
    CampusResponse,
    CampusCreate,
    CampusUpdate,
    OrganizationResponse
)

router = APIRouter(prefix="/campuses", tags=["Campuses & Branches"])

@router.get("", response_model=List[CampusResponse])
def list_campuses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user_roles = get_user_roles(current_user)
    if "SUPER_ADMIN" in user_roles:
        return db.query(Campus).filter(Campus.is_active == True).all()

    # Return only campuses the user has membership in
    permitted_campus_ids = [uc.campus_id for uc in current_user.campuses]
    return db.query(Campus).filter(
        Campus.id.in_(permitted_campus_ids),
        Campus.is_active == True
    ).all()


@router.post("", response_model=CampusResponse, status_code=status.HTTP_201_CREATED)
def create_campus(
    req: CampusCreate,
    request: Request,
    current_user: User = Depends(require_roles(["SUPER_ADMIN"])),
    db: Session = Depends(get_db)
):
    # Check duplicate code
    existing = db.query(Campus).filter(Campus.code == req.code.upper()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Campus with code '{req.code}' already exists"
        )

    org_id = req.organization_id or current_user.organization_id
    campus = Campus(
        id=str(uuid.uuid4()),
        organization_id=org_id,
        name=req.name,
        code=req.code.upper(),
        city=req.city,
        state=req.state,
        address=req.address,
        phone=req.phone,
        email=req.email,
        timezone=req.timezone,
        status=req.status
    )
    db.add(campus)
    db.commit()
    db.refresh(campus)

    log_audit_event(
        db=db,
        action="CAMPUS_CREATED",
        entity_type="CAMPUS",
        entity_id=campus.id,
        user_id=current_user.id,
        campus_id=campus.id,
        ip_address=request.client.host if request.client else "unknown",
        changes={"name": campus.name, "code": campus.code, "city": campus.city}
    )

    return campus


@router.get("/{campus_id}", response_model=CampusResponse)
def get_campus(
    campus_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user_roles = get_user_roles(current_user)
    if "SUPER_ADMIN" not in user_roles:
        permitted_ids = [uc.campus_id for uc in current_user.campuses]
        if campus_id not in permitted_ids:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied to this campus"
            )

    campus = db.query(Campus).filter(Campus.id == campus_id, Campus.is_active == True).first()
    if not campus:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campus not found"
        )
    return campus


@router.put("/{campus_id}", response_model=CampusResponse)
def update_campus(
    campus_id: str,
    req: CampusUpdate,
    request: Request,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    db: Session = Depends(get_db)
):
    user_roles = get_user_roles(current_user)
    if "SUPER_ADMIN" not in user_roles:
        permitted_ids = {uc.campus_id for uc in current_user.campuses if uc.campus_id}
        if current_user.default_campus_id:
            permitted_ids.add(current_user.default_campus_id)
        if campus_id not in permitted_ids:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: You can only update your affiliated campus."
            )

    campus = db.query(Campus).filter(Campus.id == campus_id, Campus.is_active == True).first()
    if not campus:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campus not found"
        )

    changes = {}
    for field, val in req.dict(exclude_unset=True).items():
        if val is not None:
            changes[field] = getattr(campus, field)
            setattr(campus, field, val)

    db.commit()
    db.refresh(campus)

    log_audit_event(
        db=db,
        action="CAMPUS_UPDATED",
        entity_type="CAMPUS",
        entity_id=campus.id,
        user_id=current_user.id,
        campus_id=campus.id,
        ip_address=request.client.host if request.client else "unknown",
        changes=changes
    )

    return campus

