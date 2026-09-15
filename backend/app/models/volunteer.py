import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, Enum, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.agency import VerificationStatus

class VolunteerAvailabilityStatus(str, enum.Enum):
    AVAILABLE = "AVAILABLE"
    UNAVAILABLE = "UNAVAILABLE"

class Volunteer(Base):
    __tablename__ = "volunteers"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    volunteer_code = Column(String, nullable=False, unique=True, default="V-014")
    name = Column(String, nullable=False, default="Ananya Rao")
    user_id = Column(String, ForeignKey("users.id"), nullable=True)
    verification_status = Column(Enum(VerificationStatus), default=VerificationStatus.VERIFIED, nullable=False)
    availability_status = Column(Enum(VolunteerAvailabilityStatus), default=VolunteerAvailabilityStatus.AVAILABLE, nullable=False)
    operating_radius_km = Column(Float, default=10.0, nullable=False)
    operating_area = Column(String, default="Tiptur Central & Riverside Sector")
    phone = Column(String, default="+91 98765-11014")
    email = Column(String, default="ananya.rao.cert@resqmesh.org")

    latitude = Column(Float, nullable=False, default=13.2625)
    longitude = Column(Float, nullable=False, default=76.4788)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    skills = relationship("VolunteerSkill", back_populates="volunteer", cascade="all, delete-orphan")


class VolunteerSkill(Base):
    __tablename__ = "volunteer_skills"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    volunteer_id = Column(String, ForeignKey("volunteers.id"), nullable=False)
    skill = Column(String, nullable=False)
    category = Column(String, default="First Aid")
    verification_status = Column(Enum(VerificationStatus), default=VerificationStatus.VERIFIED, nullable=False)
    verified_at = Column(DateTime, default=datetime.utcnow, nullable=True)

    volunteer = relationship("Volunteer", back_populates="skills")
