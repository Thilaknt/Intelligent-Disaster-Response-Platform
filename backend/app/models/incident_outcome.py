import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

class IncidentOutcome(Base):
    __tablename__ = "incident_outcomes"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    incident_id = Column(String, ForeignKey("incidents.id"), nullable=False, unique=True)
    
    people_rescued = Column(Integer, default=0, nullable=False)
    people_evacuated = Column(Integer, default=0, nullable=False)
    people_injured = Column(Integer, default=0, nullable=False)
    people_transported = Column(Integer, default=0, nullable=False)
    fatalities = Column(Integer, default=0, nullable=False)
    
    resolution_summary = Column(Text, nullable=False)
    closed_by = Column(String, ForeignKey("users.id"), nullable=True)
    closed_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    incident = relationship("Incident", backref="outcome")
    closed_by_user = relationship("User", foreign_keys=[closed_by])
