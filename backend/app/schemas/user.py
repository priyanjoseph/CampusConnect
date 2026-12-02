from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, EmailStr

class PermissionResponse(BaseModel):
    id: str
    code: str
    display_name: str
    category: str
    description: Optional[str] = None

class RoleResponse(BaseModel):
    id: str
    name: str
    display_name: str
    description: Optional[str] = None
    is_system: bool
    permissions: List[PermissionResponse] = []

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    phone: Optional[str] = None
    organization_id: Optional[str] = None
    default_campus_id: Optional[str] = None
    role_names: List[str] = []
    campus_ids: List[str] = []

class UserResponse(BaseModel):
    id: str
    organization_id: str
    email: str
    full_name: str
    phone: Optional[str] = None
    status: str
    default_campus_id: Optional[str] = None
    roles: List[str] = []
    campus_ids: List[str] = []
    created_at: datetime

