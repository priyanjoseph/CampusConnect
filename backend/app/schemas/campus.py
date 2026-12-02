from typing import Optional
from datetime import datetime
from pydantic import BaseModel, EmailStr

class OrganizationResponse(BaseModel):
    id: str
    name: str
    code: str
    logo_url: Optional[str] = None
    contact_email: str
    phone: Optional[str] = None
    website: Optional[str] = None

class CampusBase(BaseModel):
    name: str
    code: str
    city: str
    state: str
    address: str
    phone: str
    email: EmailStr
    timezone: str = "UTC"
    status: str = "ACTIVE"

class CampusCreate(CampusBase):
    organization_id: Optional[str] = None

class CampusUpdate(BaseModel):
    name: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    timezone: Optional[str] = None
    status: Optional[str] = None

class CampusResponse(CampusBase):
    id: str
    organization_id: str
    is_active: bool
    created_at: datetime
    updated_at: datetime

