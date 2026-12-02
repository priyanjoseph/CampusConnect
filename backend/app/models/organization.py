from sqlalchemy import Column, String, Text, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.models.base import BaseModel

class Organization(BaseModel):
    __tablename__ = "organizations"

    name = Column(String(150), nullable=False)
    code = Column(String(50), unique=True, nullable=False, index=True)
    logo_url = Column(String(500), nullable=True)
    contact_email = Column(String(120), nullable=False)
    phone = Column(String(30), nullable=True)
    website = Column(String(200), nullable=True)

    campuses = relationship("Campus", back_populates="organization", cascade="all, delete-orphan")
    users = relationship("User", back_populates="organization", cascade="all, delete-orphan")


class Campus(BaseModel):
    __tablename__ = "campuses"

    organization_id = Column(String(36), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(150), nullable=False)
    code = Column(String(30), unique=True, nullable=False, index=True)
    city = Column(String(100), nullable=False)
    state = Column(String(100), nullable=False)
    address = Column(Text, nullable=False)
    phone = Column(String(30), nullable=False)
    email = Column(String(120), nullable=False)
    timezone = Column(String(50), default="UTC", nullable=False)
    status = Column(String(20), default="ACTIVE", nullable=False)  # ACTIVE, MAINTENANCE, INACTIVE

    organization = relationship("Organization", back_populates="campuses")
    user_memberships = relationship("UserCampus", back_populates="campus", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="campus")

