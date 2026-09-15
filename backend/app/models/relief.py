import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, Enum, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

class ReliefType(str, enum.Enum):
    FOOD = "FOOD"
    WATER = "WATER"
    MEDICAL = "MEDICAL"
    SHELTER = "SHELTER"
    CLOTHING = "CLOTHING"
    BLANKETS = "BLANKETS"
    HYGIENE = "HYGIENE"
    POWER = "POWER"
    COMMUNICATION = "COMMUNICATION"
    TRANSPORT = "TRANSPORT"
    OTHER = "OTHER"

class ReliefPriority(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

class ReliefStatus(str, enum.Enum):
    REQUESTED = "REQUESTED"
    APPROVED = "APPROVED"
    ALLOCATED = "ALLOCATED"
    IN_DISTRIBUTION = "IN_DISTRIBUTION"
    DISTRIBUTED = "DISTRIBUTED"
    FULFILLED = "FULFILLED"
    REJECTED = "REJECTED"
    CANCELLED = "CANCELLED"

class ReliefRequest(Base):
    __tablename__ = "relief_requests"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    incident_id = Column(String, ForeignKey("incidents.id"), nullable=True)
    damage_assessment_id = Column(String, ForeignKey("damage_assessments.id"), nullable=True)
    shelter_id = Column(String, ForeignKey("evacuation_shelters.id"), nullable=True)
    resource_id = Column(String, ForeignKey("prepositioned_resources.id"), nullable=True)
    
    requester_id = Column(String, ForeignKey("users.id"), nullable=True)
    requesting_agency_id = Column(String, ForeignKey("agencies.id"), nullable=True)
    
    location = Column(String, nullable=False, default="Tiptur Disaster Relief Sector")
    relief_type = Column(Enum(ReliefType), default=ReliefType.FOOD, nullable=False)
    item_name = Column(String, nullable=False)
    
    # Quantity Lifecycle: distributed <= allocated <= requested
    quantity_requested = Column(Integer, default=1, nullable=False)
    quantity_allocated = Column(Integer, default=0, nullable=False)
    quantity_distributed = Column(Integer, default=0, nullable=False)
    unit = Column(String, default="units", nullable=False)
    
    priority = Column(Enum(ReliefPriority), default=ReliefPriority.MEDIUM, nullable=False)
    status = Column(Enum(ReliefStatus), default=ReliefStatus.REQUESTED, nullable=False)
    
    notes = Column(Text, nullable=True)
    
    requested_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    allocated_at = Column(DateTime, nullable=True)
    distributed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    incident = relationship("Incident", foreign_keys=[incident_id])
    damage_assessment = relationship("DamageAssessment", back_populates="relief_requests")
    shelter = relationship("EvacuationShelter", foreign_keys=[shelter_id])
    resource = relationship("PrePositionedResource", foreign_keys=[resource_id])
    requester = relationship("User", foreign_keys=[requester_id])
    requesting_agency = relationship("Agency", foreign_keys=[requesting_agency_id])
