from typing import List, Optional
from fastapi import Depends, HTTPException, status, Header, Request
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.core.security import decode_token
from backend.app.models.user import User, Role, Permission

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)

def get_current_user(
    request: Request,
    token: Optional[str] = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    if not token:
        token = request.cookies.get("cc_access_token")
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    payload = decode_token(token)
    if not payload or not payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == user_id, User.is_active == True).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User account not found or deactivated"
        )
    if user.status != "ACTIVE":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"User account is {user.status.lower()}"
        )
    
    # Verify user possesses at least one active, non-removed system role
    active_user_roles = get_user_roles(user)
    if not active_user_roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: The role assigned to this account (PRINCIPAL, HR, or PARENT) has been permanently decommissioned."
        )
    return user


# System-wide active role registry: PRINCIPAL, HR, PARENT are permanently removed
ACTIVE_ROLES = {"SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN", "TEACHER", "STUDENT", "ACCOUNTANT"}
REMOVED_ROLES = {"PRINCIPAL", "HR", "PARENT"}

def get_user_roles(user: User) -> List[str]:
    return [ur.role.name for ur in user.user_roles if ur.role and ur.role.name not in REMOVED_ROLES]


def get_user_permissions(user: User) -> List[str]:
    perms = set()
    for ur in user.user_roles:
        if ur.role:
            for p in ur.role.permissions:
                perms.add(p.code)
    return list(perms)


def require_roles(allowed_roles: List[str]):
    def role_checker(current_user: User = Depends(get_current_user)) -> User:
        user_roles = get_user_roles(current_user)
        # SUPER_ADMIN bypasses role checks
        if "SUPER_ADMIN" in user_roles:
            return current_user
        if not any(role in allowed_roles for role in user_roles):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Requires one of roles: {', '.join(allowed_roles)}"
            )
        return current_user
    return role_checker


def require_permissions(required_permissions: List[str]):
    def perm_checker(current_user: User = Depends(get_current_user)) -> User:
        user_roles = get_user_roles(current_user)
        if "SUPER_ADMIN" in user_roles:
            return current_user
        user_perms = set(get_user_permissions(current_user))
        missing = [p for p in required_permissions if p not in user_perms]
        if missing:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Missing permissions: {', '.join(missing)}"
            )
        return current_user
    return perm_checker


def resolve_campus_context(
    x_campus_id: Optional[str] = Header(None, alias="X-Campus-Id"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Optional[str]:
    """
    Validates that the active campus context requested by the client is permitted for the user.
    SUPER_ADMIN can access any campus.
    """
    if not x_campus_id:
        if current_user.default_campus_id:
            return current_user.default_campus_id
        user_campus_ids = [uc.campus_id for uc in current_user.campuses]
        if user_campus_ids:
            return user_campus_ids[0]
        first_campus = db.query(Campus).filter(Campus.is_active == True).first()
        return first_campus.id if first_campus else "c-downtown-01"

    user_roles = get_user_roles(current_user)
    if "SUPER_ADMIN" in user_roles:
        return x_campus_id

    # Check if user has membership in requested campus
    user_campus_ids = [uc.campus_id for uc in current_user.campuses]
    if current_user.default_campus_id and current_user.default_campus_id not in user_campus_ids:
        user_campus_ids.append(current_user.default_campus_id)

    if x_campus_id not in user_campus_ids:
        if current_user.default_campus_id:
            return current_user.default_campus_id
        if user_campus_ids:
            return user_campus_ids[0]
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access denied: User is not affiliated with campus {x_campus_id}"
        )
    return x_campus_id

