import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, Enum, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

class RecoveryTaskType(str, enum.Enum):
    ROAD_REPAIR = "ROAD_REPAIR"
    BUILDING_REPAIR = "BUILDING_REPAIR"
    POWER_RESTORATION = "POWER_RESTORATION"
    WATER_RESTORATION = "WATER_RESTORATION"
    DEBRIS_CLEARANCE = "DEBRIS_CLEARANCE"
    SHELTER_REPAIR = "SHELTER_REPAIR"
    MEDICAL_RECOVERY = "MEDICAL_RECOVERY"
    INFRASTRUCTURE_REPAIR = "INFRASTRUCTURE_REPAIR"
    ENVIRONMENTAL_CLEANUP = "ENVIRONMENTAL_CLEANUP"
    OTHER = "OTHER"

class RecoveryTaskStatus(str, enum.Enum):
    PLANNED = "PLANNED"
    ASSIGNED = "ASSIGNED"
    IN_PROGRESS = "IN_PROGRESS"
    BLOCKED = "BLOCKED"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"

class RecoveryPriority(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

class RecoveryTask(Base):
    __tablename__ = "recovery_tasks"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    incident_id = Column(String, ForeignKey("incidents.id"), nullable=True)
    damage_assessment_id = Column(String, ForeignKey("damage_assessments.id"), nullable=True)
    
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    task_type = Column(Enum(RecoveryTaskType), default=RecoveryTaskType.INFRASTRUCTURE_REPAIR, nullable=False)
    
    responsible_agency_id = Column(String, ForeignKey("agencies.id"), nullable=True)
    assigned_to = Column(String, ForeignKey("users.id"), nullable=True)
    
    priority = Column(Enum(RecoveryPriority), default=RecoveryPriority.MEDIUM, nullable=False)
    status = Column(Enum(RecoveryTaskStatus), default=RecoveryTaskStatus.PLANNED, nullable=False)
    progress_percent = Column(Integer, default=0, nullable=False) # 0 to 100
    
    target_date = Column(DateTime, nullable=True)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)
    
    created_by = Column(String, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    incident = relationship("Incident", foreign_keys=[incident_id])
    damage_assessment = relationship("DamageAssessment", back_populates="recovery_tasks")
    responsible_agency = relationship("Agency", foreign_keys=[responsible_agency_id])
    assignee = relationship("User", foreign_keys=[assigned_to])
    creator = relationship("User", foreign_keys=[created_by])
