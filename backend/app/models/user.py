import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime, Enum, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class UserRole(str, enum.Enum):
    ADMIN = "ADMIN"
    RESPONDER = "RESPONDER"
    CITIZEN = "CITIZEN"
    SUPER_ADMIN = "SUPER_ADMIN"
    DISPATCHER = "DISPATCHER"
    VOLUNTEER = "VOLUNTEER"
    AGENCY_OPERATOR = "AGENCY_OPERATOR"
    AGENCY_ADMIN = "AGENCY_ADMIN"

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    email = Column(String, nullable=True, unique=True)
    password_hash = Column(String, nullable=True)
    role = Column(Enum(UserRole), default=UserRole.CITIZEN, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    
    # Organization/Agency Membership (for agency admins/operators/responders)
    agency_id = Column(String, ForeignKey("agencies.id"), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    agency = relationship("Agency", foreign_keys=[agency_id], back_populates="users")
    responder = relationship("Responder", back_populates="user", uselist=False)
