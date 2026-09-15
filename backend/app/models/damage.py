import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, Enum, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from app.core.database import Base

class DamageLevel(str, enum.Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    SEVERE = "SEVERE"
    CATASTROPHIC = "CATASTROPHIC"

class AssessmentStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    IN_REVIEW = "IN_REVIEW"
    VERIFIED = "VERIFIED"
    CLOSED = "CLOSED"

class DamageAssessment(Base):
    __tablename__ = "damage_assessments"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    incident_id = Column(String, ForeignKey("incidents.id"), nullable=False, unique=True)
    assessed_by = Column(String, ForeignKey("users.id"), nullable=True)
    
    assessment_status = Column(Enum(AssessmentStatus), default=AssessmentStatus.DRAFT, nullable=False)
    estimated_damage_level = Column(Enum(DamageLevel), default=DamageLevel.MODERATE, nullable=False)
    
    # Quantifiable Impact Counts (Must be >= 0)
    people_affected = Column(Integer, default=0, nullable=False)
    people_evacuated = Column(Integer, default=0, nullable=False)
    people_injured = Column(Integer, default=0, nullable=False)
    fatalities = Column(Integer, default=0, nullable=False)
    
    buildings_damaged = Column(Integer, default=0, nullable=False)
    roads_damaged = Column(Integer, default=0, nullable=False)
    vehicles_damaged = Column(Integer, default=0, nullable=False)
    infrastructure_damaged = Column(Integer, default=0, nullable=False)
    
    # AI Assistance vs Human Verification
    ai_classification = Column(String, nullable=True)
    ai_summary = Column(Text, nullable=True)
    ai_confidence = Column(String, nullable=True)
    is_ai_assisted = Column(Boolean, default=True, nullable=False)
    
    is_human_verified = Column(Boolean, default=False, nullable=False)
    verified_by = Column(String, ForeignKey("users.id"), nullable=True)
    verified_at = Column(DateTime, nullable=True)
    
    summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    incident = relationship("Incident", foreign_keys=[incident_id])
    assessor = relationship("User", foreign_keys=[assessed_by])
    verifier = relationship("User", foreign_keys=[verified_by])
    relief_requests = relationship("ReliefRequest", back_populates="damage_assessment", cascade="all, delete-orphan")
    recovery_tasks = relationship("RecoveryTask", back_populates="damage_assessment", cascade="all, delete-orphan")
