import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, Enum, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

class AssignmentType(str, enum.Enum):
    PROFESSIONAL = "PROFESSIONAL"
    VOLUNTEER = "VOLUNTEER"

class AssignmentStatus(str, enum.Enum):
    PENDING = "PENDING"
    OFFERED = "OFFERED"
    ASSIGNED = "ASSIGNED"
    ACCEPTED = "ACCEPTED"
    DECLINED = "DECLINED"
    EN_ROUTE = "EN_ROUTE"
    ARRIVED = "ARRIVED"
    RESPONDING = "RESPONDING"
    RESOLVED = "RESOLVED"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"

class Assignment(Base):
    __tablename__ = "assignments"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    incident_id = Column(String, ForeignKey("incidents.id"), nullable=False)
    agency_id = Column(String, ForeignKey("agencies.id"), nullable=True)
    responder_id = Column(String, ForeignKey("responders.id"), nullable=True)
    volunteer_id = Column(String, ForeignKey("volunteers.id"), nullable=True)
    assigned_by = Column(String, ForeignKey("users.id"), nullable=True)

    assignment_type = Column(Enum(AssignmentType), default=AssignmentType.PROFESSIONAL, nullable=False)
    match_score = Column(Float, default=95.0)
    distance_km = Column(Float, default=2.4)
    estimated_arrival_minutes = Column(Float, default=5.0)

    status = Column(Enum(AssignmentStatus), default=AssignmentStatus.ASSIGNED, nullable=False)
    notes = Column(Text, nullable=True)
    decline_reason = Column(Text, nullable=True)

    assigned_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    accepted_at = Column(DateTime, nullable=True)
    declined_at = Column(DateTime, nullable=True)
    en_route_at = Column(DateTime, nullable=True)
    arrived_at = Column(DateTime, nullable=True)
    responding_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)

    incident = relationship("Incident", back_populates="assignments")
    responder = relationship("Responder", back_populates="assignments")
    agency = relationship("Agency", foreign_keys=[agency_id])
    assigned_by_user = relationship("User", foreign_keys=[assigned_by])

    @property
    def assignment_status(self) -> AssignmentStatus:
        return self.status

