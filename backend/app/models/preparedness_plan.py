import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, Enum, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.risk_zone import RiskType

class PlanPriority(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

class PlanStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    ACTIVE = "ACTIVE"
    COMPLETED = "COMPLETED"
    ARCHIVED = "ARCHIVED"

class ChecklistItemStatus(str, enum.Enum):
    PENDING = "PENDING"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    BLOCKED = "BLOCKED"

class PreparednessPlan(Base):
    __tablename__ = "preparedness_plans"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    risk_type = Column(Enum(RiskType), default=RiskType.MULTI_HAZARD, nullable=False)
    risk_zone_id = Column(String, ForeignKey("risk_zones.id"), nullable=True)
    target_area = Column(String, nullable=True)
    
    priority = Column(Enum(PlanPriority), default=PlanPriority.MEDIUM, nullable=False)
    status = Column(Enum(PlanStatus), default=PlanStatus.DRAFT, nullable=False)
    responsible_agency_id = Column(String, ForeignKey("agencies.id"), nullable=True)
    created_by = Column(String, ForeignKey("users.id"), nullable=True)
    due_date = Column(DateTime, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    risk_zone = relationship("RiskZone", foreign_keys=[risk_zone_id])
    responsible_agency = relationship("Agency", foreign_keys=[responsible_agency_id])
    creator = relationship("User", foreign_keys=[created_by])
    checklist_items = relationship("PreparednessChecklistItem", back_populates="plan", cascade="all, delete-orphan")

class PreparednessChecklistItem(Base):
    __tablename__ = "preparedness_checklist_items"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    plan_id = Column(String, ForeignKey("preparedness_plans.id"), nullable=False)
    task = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    assigned_agency_id = Column(String, ForeignKey("agencies.id"), nullable=True)
    required_equipment = Column(Text, nullable=True)
    required_personnel = Column(Integer, default=0, nullable=False)
    
    status = Column(Enum(ChecklistItemStatus), default=ChecklistItemStatus.PENDING, nullable=False)
    completed_at = Column(DateTime, nullable=True)
    completed_by = Column(String, ForeignKey("users.id"), nullable=True)

    plan = relationship("PreparednessPlan", back_populates="checklist_items")
    assigned_agency = relationship("Agency", foreign_keys=[assigned_agency_id])
