import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, Enum, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class ResponderStatus(str, enum.Enum):
    AVAILABLE = "AVAILABLE"
    ASSIGNED = "ASSIGNED"
    EN_ROUTE = "EN_ROUTE"
    ARRIVED = "ARRIVED"
    RESPONDING = "RESPONDING"
    OFFLINE = "OFFLINE"

class ResponderAvailability(str, enum.Enum):
    AVAILABLE = "AVAILABLE"
    BUSY = "BUSY"
    EN_ROUTE = "EN_ROUTE"
    OFFLINE = "OFFLINE"
    ON_LEAVE = "ON_LEAVE"

class ResponderVerification(str, enum.Enum):
    PENDING = "PENDING"
    VERIFIED = "VERIFIED"
    SUSPENDED = "SUSPENDED"

class Responder(Base):
    __tablename__ = "responders"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"), nullable=True)
    agency_id = Column(String, ForeignKey("agencies.id"), nullable=False)
    
    name = Column(String, nullable=False)
    role = Column(String, nullable=False) # e.g. "Fire Captain", "Paramedic"
    designation = Column(String, nullable=True) # Official rank or title
    
    status = Column(Enum(ResponderStatus), default=ResponderStatus.AVAILABLE, nullable=False)
    availability_status = Column(Enum(ResponderAvailability), default=ResponderAvailability.AVAILABLE, nullable=False)
    verification_status = Column(Enum(ResponderVerification), default=ResponderVerification.VERIFIED, nullable=False)
    operating_radius_km = Column(Float, default=15.0, nullable=False)
    
    skills = Column(String, nullable=True) # Legacy/summary string
    phone = Column(String, nullable=True)
    
    # Current active coordinates
    latitude = Column(Float, nullable=False, default=13.2625)
    longitude = Column(Float, nullable=False, default=76.4788)
    last_location_update = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id], back_populates="responder")
    agency = relationship("Agency", back_populates="responders")
    capabilities = relationship("ResponderCapability", back_populates="responder", cascade="all, delete-orphan")
    location_history = relationship("ResponderLocation", back_populates="responder", cascade="all, delete-orphan")
    assignments = relationship("Assignment", back_populates="responder")
