from typing import List, Optional
from pydantic import BaseModel, EmailStr

class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    remember_me: bool = False

class CampusBrief(BaseModel):
    id: str
    name: str
    code: str
    city: str
    status: str

class UserProfile(BaseModel):
    id: str
    email: str
    full_name: str
    phone: Optional[str] = None
    status: str
    roles: List[str]
    permissions: List[str]
    default_campus_id: Optional[str] = None
    active_campus_id: Optional[str] = None
    campuses: List[CampusBrief]
    must_change_password: bool = False

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserProfile

class RefreshRequest(BaseModel):
    refresh_token: str

class SwitchCampusRequest(BaseModel):
    campus_id: str

class RegisterRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str
    confirm_password: str

class OAuthStatusResponse(BaseModel):
    google_configured: bool
    facebook_configured: bool
    google_client_id: Optional[str] = None
