import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Boolean, DateTime, Enum, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class AgencyType(str, enum.Enum):
    FIRE_RESCUE = "FIRE_RESCUE"
    AMBULANCE = "AMBULANCE"
    POLICE = "POLICE"
    SEARCH_RESCUE = "SEARCH_RESCUE"
    NGO = "NGO"
    RELIEF = "RELIEF"
    VOLUNTEER = "VOLUNTEER"
    OTHER = "OTHER"

class VerificationStatus(str, enum.Enum):
    PENDING = "PENDING"
    VERIFIED = "VERIFIED"
    REJECTED = "REJECTED"

class OperationalStatus(str, enum.Enum):
    AVAILABLE = "AVAILABLE"
    LIMITED = "LIMITED"
    BUSY = "BUSY"
    OFFLINE = "OFFLINE"

class AgencyStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    SUSPENDED = "SUSPENDED"

class Agency(Base):
    __tablename__ = "agencies"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False)
    agency_type = Column(Enum(AgencyType), nullable=False)
    registration_id = Column(String, nullable=False, unique=True)
    description = Column(String, nullable=True)
    contact_phone = Column(String, default="+91 8134-220101")
    contact_email = Column(String, nullable=True)
    
    status = Column(Enum(AgencyStatus), default=AgencyStatus.ACTIVE, nullable=False)
    verification_status = Column(Enum(VerificationStatus), default=VerificationStatus.VERIFIED, nullable=False)
    operational_status = Column(Enum(OperationalStatus), default=OperationalStatus.AVAILABLE, nullable=False)
    is_demo = Column(Boolean, default=True, nullable=False)
    
    # Location Coordinates (Latitude, Longitude)
    latitude = Column(Float, nullable=False, default=13.2625)
    longitude = Column(Float, nullable=False, default=76.4788)
    base_location = Column(String, nullable=True) # GeoJSON Point representation

    operating_region = Column(String, default="Tiptur Sector")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    capabilities = relationship("AgencyCapability", back_populates="agency", cascade="all, delete-orphan")
    users = relationship("User", back_populates="agency", foreign_keys="[User.agency_id]")
    responders = relationship("Responder", back_populates="agency")
    vehicles = relationship("Vehicle", back_populates="agency")
    equipment = relationship("Equipment", back_populates="agency")

    @property
    def type(self) -> AgencyType:
        return self.agency_type

class AgencyCapability(Base):
    __tablename__ = "agency_capabilities"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    agency_id = Column(String, ForeignKey("agencies.id"), nullable=False)
    capability = Column(String, nullable=False) # e.g. FIRE_SUPPRESSION, URBAN_SEARCH_RESCUE
    verification_status = Column(Enum(VerificationStatus), default=VerificationStatus.VERIFIED, nullable=False)

    agency = relationship("Agency", back_populates="capabilities")
