import uuid
import secrets
import string
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.core.security import get_password_hash, verify_password
from backend.app.core.rbac import (
    get_current_user,
    require_roles,
    get_user_roles
)
from backend.app.core.audit import log_audit_event
from backend.app.models.user import User, Role, Permission, UserRole, UserCampus
from backend.app.models.organization import Campus
from backend.app.schemas.user import (
    UserResponse,
    UserCreate,
    RoleResponse,
    PermissionResponse
)

router = APIRouter(prefix="/users", tags=["Users & Role Administration"])

def generate_temp_password(length: int = 12) -> str:
    alphabet = string.ascii_letters + string.digits + "!@#$%^&*"
    while True:
        pwd = "".join(secrets.choice(alphabet) for _ in range(length))
        if (any(c.isupper() for c in pwd) and
            any(c.islower() for c in pwd) and
            any(c.isdigit() for c in pwd) and
            any(c in "!@#$%^&*" for c in pwd)):
            return pwd

# Permission matrix for direct account creation (PRINCIPAL, HR, PARENT removed)
CREATION_PERMISSIONS = {
    "SUPER_ADMIN": ["ADMIN", "SCHOOL_ADMIN", "TEACHER", "ACCOUNTANT", "STUDENT"],
    "ADMIN": ["SCHOOL_ADMIN", "TEACHER", "ACCOUNTANT"],
    "SCHOOL_ADMIN": ["TEACHER", "ACCOUNTANT"],
    "TEACHER": ["STUDENT"],
}


def _caller_campus_ids(current_user: User) -> set[str]:
    ids = {uc.campus_id for uc in (current_user.campuses or []) if uc.campus_id}
    if current_user.default_campus_id:
        ids.add(current_user.default_campus_id)
    return ids


def _validate_campus_affiliation(requested_campuses: List[Optional[str]], current_user: User) -> None:
    if "SUPER_ADMIN" in get_user_roles(current_user):
        return
    allowed = _caller_campus_ids(current_user)
    for cid in requested_campuses:
        if cid and cid not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied: User is not affiliated with campus {cid}"
            )


def _ensure_shared_campus(target_user: User, current_user: User) -> None:
    if "SUPER_ADMIN" in get_user_roles(current_user):
        return
    caller_campuses = _caller_campus_ids(current_user)
    target_campuses = {uc.campus_id for uc in (target_user.campuses or []) if uc.campus_id}
    if target_user.default_campus_id:
        target_campuses.add(target_user.default_campus_id)
    if not (caller_campuses & target_campuses):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: Target user belongs to another campus."
        )

class DirectUserCreateRequest(BaseModel):
    email: EmailStr
    full_name: str
    role_name: str
    phone: Optional[str] = None
    campus_id: Optional[str] = None
    password: Optional[str] = None  # If omitted, a temporary secure password will be generated

class DirectUserCreateResponse(BaseModel):
    user: UserResponse
    temp_password: str
    message: str

class CreateStudentRequest(BaseModel):
    full_name: str
    email: EmailStr
    admission_number: str
    class_name: str
    section: str
    academic_year: Optional[str] = "2026-2027"
    date_of_birth: Optional[str] = None
    phone: Optional[str] = None
    campus_id: Optional[str] = None
    password: Optional[str] = None

class CreateStudentResponse(BaseModel):
    student: UserResponse
    temp_password: str
    admission_number: str
    class_name: str
    section: str
    academic_year: str
    message: str

class ProvisionStudentParentRequest(BaseModel):
    # Parent details
    parent_email: EmailStr
    parent_name: str
    parent_phone: Optional[str] = None
    parent_password: Optional[str] = None
    
    # Student details
    student_email: EmailStr
    student_name: str
    admission_number: Optional[str] = None
    class_name: Optional[str] = None
    section: Optional[str] = None
    student_phone: Optional[str] = None
    student_password: Optional[str] = None
    campus_id: Optional[str] = None

class ProvisionStudentParentResponse(BaseModel):
    parent: UserResponse
    parent_temp_password: str
    student: UserResponse
    student_temp_password: str
    message: str


@router.get("", response_model=List[UserResponse])
def list_users(
    role: Optional[str] = None,
    campus_id: Optional[str] = None,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    db: Session = Depends(get_db)
):
    query = db.query(User).filter(User.is_active == True)
    
    user_roles = get_user_roles(current_user)
    if "SUPER_ADMIN" not in user_roles:
        permitted_campus_ids = list(_caller_campus_ids(current_user))
        if campus_id:
            if campus_id not in permitted_campus_ids:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Access denied: User is not affiliated with campus {campus_id}"
                )
            query = query.join(UserCampus).filter(UserCampus.campus_id == campus_id)
        else:
            query = query.join(UserCampus).filter(UserCampus.campus_id.in_(permitted_campus_ids))
    elif campus_id:
        query = query.join(UserCampus).filter(UserCampus.campus_id == campus_id)

    users = query.all()
    results = []
    for u in users:
        u_roles = [ur.role.name for ur in u.user_roles if ur.role]
        if role and role not in u_roles:
            continue
        u_campuses = [uc.campus_id for uc in u.campuses]
        results.append(
            UserResponse(
                id=u.id,
                organization_id=u.organization_id,
                email=u.email,
                full_name=u.full_name,
                phone=u.phone,
                status=u.status,
                default_campus_id=u.default_campus_id,
                roles=u_roles,
                campus_ids=u_campuses,
                created_at=u.created_at
            )
        )
    return results


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user_standard(
    req: UserCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    caller_roles = get_user_roles(current_user)
    
    # Extract requested roles
    target_role_names = [r.upper().strip() for r in req.role_names] if req.role_names else ["STUDENT"]
    
    # Determine allowed creation roles
    allowed_targets = []
    for cr in caller_roles:
        if cr in CREATION_PERMISSIONS:
            allowed_targets.extend(CREATION_PERMISSIONS[cr])
    allowed_targets = list(set(allowed_targets))

    # RBAC check: verify caller is authorized to create each requested role
    for target_role_name in target_role_names:
        # Super Admin check
        if target_role_name == "SUPER_ADMIN" and "SUPER_ADMIN" not in caller_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Unauthorized: Only an existing Super Administrator can provision a Super Administrator account."
            )
        if target_role_name not in allowed_targets:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access Denied: Your role ({', '.join(caller_roles)}) is not permitted to create users with role '{target_role_name}'."
            )

    # Check duplicate email
    email_clean = req.email.lower().strip()
    existing = db.query(User).filter(User.email == email_clean).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"User with email '{email_clean}' already exists."
        )

    # Password validation
    if len(req.password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must be at least 8 characters long."
        )

    _validate_campus_affiliation([req.default_campus_id, *req.campus_ids], current_user)
    campus_id = req.default_campus_id or (req.campus_ids[0] if req.campus_ids else current_user.default_campus_id)
    org_id = req.organization_id or current_user.organization_id

    new_user = User(
        id=str(uuid.uuid4()),
        organization_id=org_id,
        email=email_clean,
        password_hash=get_password_hash(req.password),
        full_name=req.full_name.strip(),
        phone=req.phone or "",
        status="ACTIVE",
        default_campus_id=campus_id,
        must_change_password=True
    )
    db.add(new_user)
    db.flush()

    assigned_roles = []
    for r_name in target_role_names:
        if r_name in ["PRINCIPAL", "HR", "PARENT"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Role '{r_name}' has been permanently decommissioned and cannot be assigned."
            )
        role_obj = db.query(Role).filter(Role.name == r_name).first()
        if role_obj:
            db.add(UserRole(user_id=new_user.id, role_id=role_obj.id))
            assigned_roles.append(role_obj.name)

    if campus_id:
        db.add(UserCampus(user_id=new_user.id, campus_id=campus_id, is_primary=True))
    for cid in req.campus_ids:
        if cid != campus_id:
            db.add(UserCampus(user_id=new_user.id, campus_id=cid, is_primary=False))

    db.commit()

    log_audit_event(
        db=db,
        action="USER_CREATED",
        entity_type="USER",
        entity_id=new_user.id,
        user_id=current_user.id,
        campus_id=campus_id,
        ip_address=request.client.host if request.client else "unknown",
        changes={"email": new_user.email, "roles": assigned_roles, "creator_id": current_user.id}
    )

    return UserResponse(
        id=new_user.id,
        organization_id=new_user.organization_id,
        email=new_user.email,
        full_name=new_user.full_name,
        phone=new_user.phone,
        status=new_user.status,
        default_campus_id=new_user.default_campus_id,
        roles=assigned_roles,
        campus_ids=req.campus_ids if req.campus_ids else ([campus_id] if campus_id else []),
        created_at=new_user.created_at
    )


@router.post("/create", response_model=DirectUserCreateResponse, status_code=status.HTTP_201_CREATED)
def direct_create_user(
    req: DirectUserCreateRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    caller_roles = get_user_roles(current_user)
    target_role_name = req.role_name.upper().strip()

    if target_role_name in ["PRINCIPAL", "HR", "PARENT"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Role '{target_role_name}' has been permanently decommissioned and cannot be created."
        )

    # Determine allowed creation roles
    allowed_targets = []
    for cr in caller_roles:
        if cr in CREATION_PERMISSIONS:
            allowed_targets.extend(CREATION_PERMISSIONS[cr])
    allowed_targets = list(set(allowed_targets))

    if target_role_name not in allowed_targets:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access Denied: Your role ({', '.join(caller_roles)}) is not permitted to create users with role '{target_role_name}'. Allowed roles: {', '.join(allowed_targets) if allowed_targets else 'None'}."
        )

    # Validate target role exists
    target_role = db.query(Role).filter(Role.name == target_role_name).first()
    if not target_role:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Role '{target_role_name}' does not exist in the system."
        )

    # Check email duplicate
    email_clean = req.email.lower().strip()
    existing = db.query(User).filter(User.email == email_clean).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"An account with email '{email_clean}' already exists."
        )

    # Password generation or validation
    temp_password = req.password.strip() if req.password else generate_temp_password(12)
    if len(temp_password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must be at least 8 characters long."
        )

    _validate_campus_affiliation([req.campus_id], current_user)
    campus_id = req.campus_id or current_user.default_campus_id
    new_user = User(
        id=str(uuid.uuid4()),
        organization_id=current_user.organization_id,
        email=email_clean,
        password_hash=get_password_hash(temp_password),
        full_name=req.full_name.strip(),
        phone=req.phone or "",
        status="ACTIVE",
        default_campus_id=campus_id,
        must_change_password=True
    )
    db.add(new_user)
    db.flush()

    db.add(UserRole(user_id=new_user.id, role_id=target_role.id))
    if campus_id:
        db.add(UserCampus(user_id=new_user.id, campus_id=campus_id, is_primary=True))

    db.commit()

    log_audit_event(
        db=db,
        action="USER_DIRECT_CREATED",
        entity_type="USER",
        entity_id=new_user.id,
        user_id=current_user.id,
        campus_id=campus_id,
        ip_address=request.client.host if request.client else "unknown",
        changes={"email": new_user.email, "role": target_role_name, "creator_id": current_user.id}
    )

    user_resp = UserResponse(
        id=new_user.id,
        organization_id=new_user.organization_id,
        email=new_user.email,
        full_name=new_user.full_name,
        phone=new_user.phone,
        status=new_user.status,
        default_campus_id=new_user.default_campus_id,
        roles=[target_role_name],
        campus_ids=[campus_id] if campus_id else [],
        created_at=new_user.created_at
    )

    return DirectUserCreateResponse(
        user=user_resp,
        temp_password=temp_password,
        message=f"Account created successfully for {new_user.email}. Provide the temporary password securely to the user."
    )


@router.post("/create-student", response_model=CreateStudentResponse, status_code=status.HTTP_201_CREATED)
def create_student_account(
    req: CreateStudentRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    caller_roles = get_user_roles(current_user)
    
    # 1. Enforce RBAC: Caller must be Teacher or higher administration
    allowed_creators = ["TEACHER", "ADMIN", "SCHOOL_ADMIN", "SUPER_ADMIN"]
    if not any(r in caller_roles for r in allowed_creators):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access Denied: Your role ({', '.join(caller_roles)}) is not permitted to create student accounts."
        )

    _validate_campus_affiliation([req.campus_id], current_user)

    # 2. Check email uniqueness in Database
    email_clean = req.email.lower().strip()
    existing_user = db.query(User).filter(User.email == email_clean).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"An account with email '{email_clean}' already exists."
        )

    # 3. Check admission number uniqueness
    adm_clean = req.admission_number.strip().upper()
    from backend.app.api.v1.core_erp import STUDENTS
    for s in STUDENTS:
        if s.get("admission_number", "").upper() == adm_clean:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Student admission number '{adm_clean}' is already registered in the system."
            )

    # 4. Resolve campus
    _validate_campus_affiliation([req.campus_id], current_user)
    campus_id = req.campus_id or current_user.default_campus_id
    if not campus_id and current_user.campuses:
        campus_id = current_user.campuses[0].campus_id

    # 5. Find STUDENT role
    student_role = db.query(Role).filter(Role.name == "STUDENT").first()
    if not student_role:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="System configuration error: STUDENT role not found."
        )

    # 6. Generate secure temporary password
    temp_pwd = req.password.strip() if req.password else generate_temp_password(12)
    if len(temp_pwd) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must be at least 8 characters long."
        )

    # 7. Create database user and persistent Student row
    from datetime import date as date_type
    from backend.app.models.erp import Student as StudentModel, SchoolClass as SchoolClassModel, ClassSection as ClassSectionModel
    if db.query(StudentModel).filter(StudentModel.admission_number == adm_clean).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Student admission number '{adm_clean}' is already registered in the system."
        )

    student_user = User(
        id=str(uuid.uuid4()),
        organization_id=current_user.organization_id,
        email=email_clean,
        password_hash=get_password_hash(temp_pwd),
        full_name=req.full_name.strip(),
        phone=req.phone or "",
        status="ACTIVE",
        default_campus_id=campus_id,
        must_change_password=True
    )
    name_parts = req.full_name.strip().split()
    first_n = name_parts[0]
    last_n = " ".join(name_parts[1:]) if len(name_parts) > 1 else ""
    dob_val = date_type.fromisoformat(req.date_of_birth[:10]) if req.date_of_birth else date_type(2010, 1, 1)
    cls_row = db.query(SchoolClassModel).filter(SchoolClassModel.name == req.class_name).first()
    sec_row = db.query(ClassSectionModel).filter(ClassSectionModel.name == req.section).first()

    try:
        db.add(student_user)
        db.flush()

        db.add(UserRole(user_id=student_user.id, role_id=student_role.id))
        if campus_id:
            db.add(UserCampus(user_id=student_user.id, campus_id=campus_id, is_primary=True))
        if campus_id and cls_row and sec_row:
            db.add(StudentModel(
                id=student_user.id,
                campus_id=campus_id,
                user_id=student_user.id,
                admission_number=adm_clean,
                roll_number=str(len(STUDENTS) + 101),
                first_name=first_n,
                last_name=last_n,
                date_of_birth=dob_val,
                gender="UNSPECIFIED",
                email=email_clean,
                phone=req.phone or "",
                class_id=cls_row.id,
                section_id=sec_row.id,
                admission_date=date_type.today(),
                status="ACTIVE"
            ))
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to persist student account."
        )

    # 8. Register in STUDENTS repository
    student_record = {
        "id": student_user.id,
        "user_id": student_user.id,
        "campus_id": campus_id,
        "admission_number": adm_clean,
        "roll_number": str(len(STUDENTS) + 101),
        "first_name": req.full_name.strip().split()[0],
        "last_name": " ".join(req.full_name.strip().split()[1:]) if len(req.full_name.strip().split()) > 1 else "",
        "full_name": req.full_name.strip(),
        "date_of_birth": req.date_of_birth or "2010-01-01",
        "gender": "UNSPECIFIED",
        "blood_group": "O+",
        "class_name": req.class_name,
        "section_name": req.section,
        "academic_year": req.academic_year or "2026-2027",
        "admission_date": datetime.utcnow().strftime("%Y-%m-%d"),
        "emergency_contact_phone": req.phone or "",
        "status": "ACTIVE",
        "attendance_pct": 100.0,
        "gpa": 0.0,
        "fee_status": "PENDING",
        "fee_balance": 0.00
    }
    STUDENTS.insert(0, student_record)

    log_audit_event(
        db=db,
        action="STUDENT_ACCOUNT_CREATED",
        entity_type="USER",
        entity_id=student_user.id,
        user_id=current_user.id,
        campus_id=campus_id,
        ip_address=request.client.host if request.client else "unknown",
        changes={
            "student_email": email_clean,
            "admission_number": adm_clean,
            "class_name": req.class_name,
            "section": req.section,
            "creator_id": current_user.id
        }
    )

    student_resp = UserResponse(
        id=student_user.id,
        organization_id=student_user.organization_id,
        email=student_user.email,
        full_name=student_user.full_name,
        phone=student_user.phone,
        status=student_user.status,
        default_campus_id=student_user.default_campus_id,
        roles=["STUDENT"],
        campus_ids=[campus_id] if campus_id else [],
        created_at=student_user.created_at
    )

    return CreateStudentResponse(
        student=student_resp,
        temp_password=temp_pwd,
        admission_number=adm_clean,
        class_name=req.class_name,
        section=req.section,
        academic_year=req.academic_year or "2026-2027",
        message=f"Student account created successfully for {student_user.full_name} ({adm_clean}). Provide credentials to student."
    )


@router.post("/provision-student-parent", status_code=status.HTTP_410_GONE)
def provision_student_parent():
    raise HTTPException(
        status_code=status.HTTP_410_GONE,
        detail="The PARENT role and student-parent provision workflow have been permanently decommissioned. Teachers and Administrators should create Student accounts directly via /api/v1/users/create-student."
    )


class UserStatusUpdate(BaseModel):
    status: str

@router.put("/{user_id}/status", response_model=UserResponse)
def update_user_status(
    user_id: str,
    req: UserStatusUpdate,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN"])),
    db: Session = Depends(get_db)
):
    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    _ensure_shared_campus(target_user, current_user)
    caller_roles = get_user_roles(current_user)
    target_roles = [ur.role.name for ur in target_user.user_roles if ur.role]

    if "SUPER_ADMIN" in target_roles and "SUPER_ADMIN" not in caller_roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Unauthorized: Only a Super Administrator can modify another Super Administrator account."
        )

    if target_user.id == current_user.id and req.status.upper() != "ACTIVE":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Self-deactivation of your own active administrative account is prohibited."
        )

    target_user.status = req.status.upper()
    db.commit()

    user_roles = [ur.role.name for ur in target_user.user_roles if ur.role]
    user_campuses = [uc.campus_id for uc in target_user.campuses]

    log_audit_event(
        db=db,
        action="USER_STATUS_UPDATED",
        entity_type="USER",
        entity_id=target_user.id,
        user_id=current_user.id,
        changes={"email": target_user.email, "new_status": target_user.status}
    )

    return UserResponse(
        id=target_user.id,
        organization_id=target_user.organization_id,
        email=target_user.email,
        full_name=target_user.full_name,
        phone=target_user.phone,
        status=target_user.status,
        default_campus_id=target_user.default_campus_id,
        roles=user_roles,
        campus_ids=user_campuses,
        created_at=target_user.created_at
    )


class ResetPasswordAdminRequest(BaseModel):
    new_password: Optional[str] = None

@router.post("/{user_id}/reset-password")
def reset_user_password_admin(
    user_id: str,
    req: ResetPasswordAdminRequest,
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN"])),
    db: Session = Depends(get_db)
):
    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    _ensure_shared_campus(target_user, current_user)
    caller_roles = get_user_roles(current_user)
    target_roles = [ur.role.name for ur in target_user.user_roles if ur.role]

    if "SUPER_ADMIN" in target_roles and "SUPER_ADMIN" not in caller_roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Unauthorized: Only a Super Administrator can reset another Super Administrator's password."
        )

    new_pwd = req.new_password.strip() if req.new_password else generate_temp_password(12)
    target_user.password_hash = get_password_hash(new_pwd)
    target_user.must_change_password = True
    db.commit()

    log_audit_event(
        db=db,
        action="USER_PASSWORD_RESET_BY_ADMIN",
        entity_type="USER",
        entity_id=target_user.id,
        user_id=current_user.id,
        changes={"email": target_user.email}
    )

    return {
        "success": True,
        "message": f"Password reset successfully for {target_user.email}.",
        "temp_password": new_pwd
    }


@router.get("/roles", response_model=List[RoleResponse])
def list_roles(
    current_user: User = Depends(require_roles(["SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"])),
    db: Session = Depends(get_db)
):
    roles = db.query(Role).all()
    out = []
    for r in roles:
        p_list = [
            PermissionResponse(
                id=p.id,
                code=p.code,
                display_name=p.display_name,
                category=p.category,
                description=p.description
            )
            for p in r.permissions
        ]
        out.append(
            RoleResponse(
                id=r.id,
                name=r.name,
                display_name=r.display_name,
                description=r.description,
                is_system=r.is_system,
                permissions=p_list
            )
        )
    return out


@router.get("/permissions", response_model=List[PermissionResponse])
def list_permissions(
    current_user: User = Depends(require_roles(["SUPER_ADMIN"])),
    db: Session = Depends(get_db)
):
    perms = db.query(Permission).all()
    return [
        PermissionResponse(
            id=p.id,
            code=p.code,
            display_name=p.display_name,
            category=p.category,
            description=p.description
        )
        for p in perms
    ]
