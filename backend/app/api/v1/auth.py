import uuid
import time
import threading
from collections import defaultdict
from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request, Response
from sqlalchemy.orm import Session
from backend.app.core.config import settings
from backend.app.core.database import get_db
from backend.app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    create_refresh_token,
    decode_token
)
from backend.app.core.rbac import (
    get_current_user,
    get_user_roles,
    get_user_permissions,
    resolve_campus_context
)
from backend.app.core.audit import log_audit_event
from backend.app.models.user import User, RefreshToken, UserRole, UserCampus, Role
from backend.app.models.organization import Campus, Organization
from backend.app.schemas.auth import (
    LoginRequest,
    TokenResponse,
    UserProfile,
    CampusBrief,
    RefreshRequest,
    SwitchCampusRequest,
    RegisterRequest,
    ChangePasswordRequest,
    OAuthStatusResponse
)

router = APIRouter(prefix="/auth", tags=["Authentication & Identity"])

_MEM_RATE_STORE = defaultdict(list)
_MEM_RATE_LOCK = threading.Lock()

def _check_rate_limit(request: Request, bucket: str):
    if not settings.RATE_LIMIT_ENABLED or settings.ENVIRONMENT == "test":
        return
    client_ip = request.client.host if request.client else "unknown"
    key = f"rl:{bucket}:{client_ip}"
    limit = settings.RATE_LIMIT_LOGIN_MAX
    window = settings.RATE_LIMIT_WINDOW_SECONDS

    # Try Redis first for distributed multi-worker rate limiting
    if settings.REDIS_URL:
        try:
            import redis
            r = redis.from_url(settings.REDIS_URL, socket_connect_timeout=1, socket_timeout=1)
            cnt = r.incr(key)
            if cnt == 1:
                r.expire(key, window)
            if cnt > limit:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many authentication attempts. Please wait a minute and try again."
                )
            return
        except HTTPException:
            raise
        except Exception:
            pass

    # Thread-safe in-memory sliding window fallback
    now = time.time()
    with _MEM_RATE_LOCK:
        timestamps = [t for t in _MEM_RATE_STORE[key] if now - t < window]
        if len(timestamps) >= limit:
            _MEM_RATE_STORE[key] = timestamps
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many authentication attempts. Please wait a minute and try again."
            )
        timestamps.append(now)
        _MEM_RATE_STORE[key] = timestamps

def _set_auth_cookies(response: Response, access_token: str, refresh_token: str):
    response.set_cookie(
        key="cc_access_token",
        value=access_token,
        httponly=True,
        secure=settings.effective_cookie_secure,
        samesite=settings.COOKIE_SAMESITE,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/"
    )
    response.set_cookie(
        key="cc_refresh_token",
        value=refresh_token,
        httponly=True,
        secure=settings.effective_cookie_secure,
        samesite=settings.COOKIE_SAMESITE,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        path="/api/v1/auth"
    )

def _clear_auth_cookies(response: Response):
    response.delete_cookie(key="cc_access_token", path="/")
    response.delete_cookie(key="cc_refresh_token", path="/api/v1/auth")

def build_user_profile(user: User, db: Session, active_campus_id: str = None) -> UserProfile:
    user_roles = get_user_roles(user)
    user_perms = get_user_permissions(user)

    # Determine permitted campuses
    if "SUPER_ADMIN" in user_roles:
        all_campuses = db.query(Campus).filter(Campus.is_active == True).all()
        campus_briefs = [
            CampusBrief(
                id=c.id,
                name=c.name,
                code=c.code,
                city=c.city,
                status=c.status
            )
            for c in all_campuses
        ]
    else:
        campus_briefs = [
            CampusBrief(
                id=uc.campus.id,
                name=uc.campus.name,
                code=uc.campus.code,
                city=uc.campus.city,
                status=uc.campus.status
            )
            for uc in user.campuses if uc.campus and uc.campus.is_active
        ]

    # Resolve active campus
    resolved_active_campus = active_campus_id or user.default_campus_id
    if not resolved_active_campus and campus_briefs:
        resolved_active_campus = campus_briefs[0].id

    return UserProfile(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        phone=user.phone,
        status=user.status,
        roles=user_roles,
        permissions=user_perms,
        default_campus_id=user.default_campus_id,
        active_campus_id=resolved_active_campus,
        campuses=campus_briefs,
        must_change_password=bool(getattr(user, "must_change_password", False))
    )


@router.post("/login", response_model=TokenResponse)
def login(
    req: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db)
):
    _check_rate_limit(request, "login")
    search_email = req.email.lower().strip()
    user = db.query(User).filter(User.email == search_email, User.is_active == True).first()
    if not user and "@campusconnect.edu" in search_email:
        alt_email = search_email.replace("@campusconnect.edu", "@nuvox.edu")
        user = db.query(User).filter(User.email == alt_email, User.is_active == True).first()
    elif not user and "@nuvox.edu" in search_email:
        alt_email = search_email.replace("@nuvox.edu", "@campusconnect.edu")
        user = db.query(User).filter(User.email == alt_email, User.is_active == True).first()
    if not user or not verify_password(req.password, user.password_hash):
        log_audit_event(
            db=db,
            action="AUTH_LOGIN_FAILED",
            entity_type="AUTH",
            ip_address=request.client.host if request.client else "unknown",
            user_agent=request.headers.get("user-agent"),
            changes={"attempted_email": req.email}
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email address or password"
        )

    if user.status != "ACTIVE":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Your account is currently {user.status.lower()}. Please contact the administrator."
        )

    # Enforce active role check: reject permanently decommissioned roles (PRINCIPAL, HR, PARENT)
    user_roles = get_user_roles(user)
    if not user_roles:
        log_audit_event(
            db=db,
            action="AUTH_LOGIN_DECOMMISSIONED_ROLE_REJECTED",
            entity_type="AUTH",
            ip_address=request.client.host if request.client else "unknown",
            user_agent=request.headers.get("user-agent"),
            changes={"attempted_email": req.email, "reason": "Role permanently removed from system"}
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: The role associated with this account (PRINCIPAL, HR, or PARENT) has been permanently decommissioned."
        )

    # Update last login time
    user.last_login_at = datetime.utcnow()
    db.commit()

    # Generate tokens
    access_token = create_access_token(data={"sub": user.id, "email": user.email})
    refresh_token_str = create_refresh_token(user.id)

    # Save refresh token record
    rf_record = RefreshToken(
        id=str(uuid.uuid4()),
        user_id=user.id,
        token_hash=refresh_token_str[-32:],
        expires_at=datetime.utcnow() + timedelta(days=7)
    )
    db.add(rf_record)
    db.commit()

    log_audit_event(
        db=db,
        action="AUTH_LOGIN_SUCCESS",
        entity_type="AUTH",
        user_id=user.id,
        campus_id=user.default_campus_id,
        ip_address=request.client.host if request.client else "unknown",
        user_agent=request.headers.get("user-agent"),
        changes={"email": user.email}
    )

    profile = build_user_profile(user, db)
    _set_auth_cookies(response, access_token, refresh_token_str)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token_str,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=profile
    )


@router.post("/admin-login", response_model=TokenResponse)
def admin_login(
    req: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db)
):
    _check_rate_limit(request, "admin_login")
    search_email = req.email.lower().strip()
    user = db.query(User).filter(User.email == search_email, User.is_active == True).first()
    if not user and "@campusconnect.edu" in search_email:
        alt_email = search_email.replace("@campusconnect.edu", "@nuvox.edu")
        user = db.query(User).filter(User.email == alt_email, User.is_active == True).first()
    elif not user and "@nuvox.edu" in search_email:
        alt_email = search_email.replace("@nuvox.edu", "@campusconnect.edu")
        user = db.query(User).filter(User.email == alt_email, User.is_active == True).first()

    if not user or not verify_password(req.password, user.password_hash):
        log_audit_event(
            db=db,
            action="AUTH_ADMIN_LOGIN_FAILED",
            entity_type="AUTH",
            ip_address=request.client.host if request.client else "unknown",
            user_agent=request.headers.get("user-agent"),
            changes={"attempted_email": req.email, "portal": "ADMIN"}
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect administrative email address or password."
        )

    if user.status != "ACTIVE":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Your account is currently {user.status.lower()}. Please contact system administration."
        )

    user_roles = get_user_roles(user)
    admin_roles = {"SUPER_ADMIN", "ADMIN", "SCHOOL_ADMIN"}
    if not any(role in admin_roles for role in user_roles):
        log_audit_event(
            db=db,
            action="AUTH_ADMIN_ACCESS_DENIED",
            entity_type="AUTH",
            user_id=user.id,
            ip_address=request.client.host if request.client else "unknown",
            user_agent=request.headers.get("user-agent"),
            changes={"email": user.email, "roles": user_roles, "reason": "Non-admin attempted admin portal login"}
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: Administrative authorization required."
        )

    user.last_login_at = datetime.utcnow()
    db.commit()

    access_token = create_access_token(data={"sub": user.id, "email": user.email})
    refresh_token_str = create_refresh_token(user.id)

    rf_record = RefreshToken(
        id=str(uuid.uuid4()),
        user_id=user.id,
        token_hash=refresh_token_str[-32:],
        expires_at=datetime.utcnow() + timedelta(days=7)
    )
    db.add(rf_record)
    db.commit()

    log_audit_event(
        db=db,
        action="AUTH_ADMIN_LOGIN_SUCCESS",
        entity_type="AUTH",
        user_id=user.id,
        campus_id=user.default_campus_id,
        ip_address=request.client.host if request.client else "unknown",
        user_agent=request.headers.get("user-agent"),
        changes={"email": user.email, "roles": user_roles}
    )

    profile = build_user_profile(user, db)
    _set_auth_cookies(response, access_token, refresh_token_str)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token_str,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=profile
    )


@router.post("/change-password", response_model=TokenResponse)
def change_password(
    req: ChangePasswordRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not verify_password(req.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password verification failed."
        )

    if len(req.new_password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be at least 8 characters long."
        )

    if req.new_password != req.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password and confirmation do not match."
        )

    if verify_password(req.new_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password cannot be the same as your current password."
        )

    current_user.password_hash = get_password_hash(req.new_password)
    current_user.must_change_password = False
    db.commit()

    log_audit_event(
        db=db,
        action="PASSWORD_CHANGED",
        entity_type="USER",
        entity_id=current_user.id,
        user_id=current_user.id,
        ip_address=request.client.host if request.client else "unknown",
        changes={"email": current_user.email}
    )

    access_token = create_access_token(data={"sub": current_user.id, "email": current_user.email})
    refresh_token_str = create_refresh_token(current_user.id)

    profile = build_user_profile(current_user, db)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token_str,
        token_type="bearer",
        expires_in=60 * 24 * 60,
        user=profile
    )


@router.post("/refresh", response_model=TokenResponse)
def refresh_token(
    req: RefreshRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db)
):
    _check_rate_limit(request, "refresh")
    payload = decode_token(req.refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token"
        )
    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == user_id, User.is_active == True).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    new_access_token = create_access_token(data={"sub": user.id, "email": user.email})
    new_refresh_token_str = create_refresh_token(user.id)

    profile = build_user_profile(user, db)
    _set_auth_cookies(response, new_access_token, new_refresh_token_str)

    return TokenResponse(
        access_token=new_access_token,
        refresh_token=new_refresh_token_str,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=profile
    )


@router.get("/me", response_model=UserProfile)
def get_current_user_profile(
    current_user: User = Depends(get_current_user),
    campus_id: Optional[str] = Depends(resolve_campus_context),
    db: Session = Depends(get_db)
):
    return build_user_profile(current_user, db, active_campus_id=campus_id)


@router.post("/switch-campus", response_model=UserProfile)
def switch_campus(
    req: SwitchCampusRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user_roles = get_user_roles(current_user)

    campus = db.query(Campus).filter(Campus.id == req.campus_id, Campus.is_active == True).first()
    if not campus:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Selected campus does not exist"
        )

    if "SUPER_ADMIN" not in user_roles:
        user_campus_ids = [uc.campus_id for uc in current_user.campuses]
        if req.campus_id not in user_campus_ids:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have access to the selected campus"
            )

    current_user.default_campus_id = req.campus_id
    db.commit()

    log_audit_event(
        db=db,
        action="CAMPUS_SWITCHED",
        entity_type="CAMPUS",
        entity_id=req.campus_id,
        user_id=current_user.id,
        campus_id=req.campus_id,
        ip_address=request.client.host if request.client else "unknown",
        changes={"new_campus_id": req.campus_id, "campus_name": campus.name}
    )

    return build_user_profile(current_user, db, active_campus_id=req.campus_id)


@router.post("/logout")
def logout(
    request: Request,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    _clear_auth_cookies(response)
    log_audit_event(
        db=db,
        action="AUTH_LOGOUT",
        entity_type="AUTH",
        user_id=current_user.id,
        campus_id=current_user.default_campus_id,
        ip_address=request.client.host if request.client else "unknown"
    )
    return {"success": True, "message": "Successfully logged out"}


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    req: RegisterRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    if len(req.password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must be at least 8 characters long."
        )

    search_email = req.email.lower().strip()

    existing = db.query(User).filter(User.email == search_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists. Please sign in or use another email."
        )

    org = db.query(Organization).first()
    if not org:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="System organization is not initialized."
        )

    default_campus = db.query(Campus).filter(Campus.is_active == True).first()
    default_campus_id = default_campus.id if default_campus else None

    # Public registration assigns only the active STUDENT role (PARENT is permanently decommissioned)
    public_role = db.query(Role).filter(Role.name == "STUDENT").first()
    if not public_role:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Default student role is not configured."
        )

    new_user = User(
        id=str(uuid.uuid4()),
        organization_id=org.id,
        email=search_email,
        password_hash=get_password_hash(req.password),
        full_name=req.full_name.strip(),
        phone="",
        status="ACTIVE",
        default_campus_id=default_campus_id,
        last_login_at=datetime.utcnow(),
        must_change_password=False
    )
    db.add(new_user)
    db.flush()

    if public_role:
        db.add(UserRole(user_id=new_user.id, role_id=public_role.id))
    if default_campus_id:
        db.add(UserCampus(user_id=new_user.id, campus_id=default_campus_id, is_primary=True))

    db.commit()

    log_audit_event(
        db=db,
        action="AUTH_REGISTER_SUCCESS",
        entity_type="AUTH",
        user_id=new_user.id,
        campus_id=default_campus_id,
        ip_address=request.client.host if request.client else "unknown",
        user_agent=request.headers.get("user-agent"),
        changes={"email": new_user.email, "assigned_role": public_role.name}
    )

    access_token = create_access_token(data={"sub": new_user.id, "email": new_user.email})
    refresh_token_str = create_refresh_token(new_user.id)

    rf_record = RefreshToken(
        id=str(uuid.uuid4()),
        user_id=new_user.id,
        token_hash=refresh_token_str[-32:],
        expires_at=datetime.utcnow() + timedelta(days=7)
    )
    db.add(rf_record)
    db.commit()

    profile = build_user_profile(new_user, db)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token_str,
        token_type="bearer",
        expires_in=60 * 24 * 60,
        user=profile
    )


@router.get("/oauth/status", response_model=OAuthStatusResponse)
def get_oauth_status():
    from backend.app.core.config import settings
    return OAuthStatusResponse(
        google_configured=bool(settings.GOOGLE_CLIENT_ID and settings.GOOGLE_CLIENT_SECRET),
        facebook_configured=bool(settings.FACEBOOK_APP_ID and settings.FACEBOOK_APP_SECRET),
        google_client_id=settings.GOOGLE_CLIENT_ID if settings.GOOGLE_CLIENT_ID else None
    )


@router.post("/oauth/google")
def google_oauth_login():
    from backend.app.core.config import settings
    if not (settings.GOOGLE_CLIENT_ID and settings.GOOGLE_CLIENT_SECRET):
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="Google OAuth 2.0 is not configured on this server."
        )
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Google OAuth authorization credential is required."
    )


@router.post("/oauth/facebook")
def facebook_oauth_login():
    from backend.app.core.config import settings
    if not (settings.FACEBOOK_APP_ID and settings.FACEBOOK_APP_SECRET):
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="Facebook Login is not configured on this server."
        )
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Facebook access token is required."
    )
