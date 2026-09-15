import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Enum, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class CapabilityType(str, enum.Enum):
    FIRE_SUPPRESSION = "FIRE_SUPPRESSION"
    SEARCH_RESCUE = "SEARCH_RESCUE"
    URBAN_SEARCH_RESCUE = "URBAN_SEARCH_RESCUE"
    MEDICAL_RESPONSE = "MEDICAL_RESPONSE"
    FIRST_AID = "FIRST_AID"
    AMBULANCE_RESPONSE = "AMBULANCE_RESPONSE"
    FLOOD_RESCUE = "FLOOD_RESCUE"
    EVACUATION = "EVACUATION"
    RELIEF_DISTRIBUTION = "RELIEF_DISTRIBUTION"
    TRAFFIC_CONTROL = "TRAFFIC_CONTROL"
    SECURITY = "SECURITY"
    HAZMAT_RESPONSE = "HAZMAT_RESPONSE"
    OTHER = "OTHER"

class ResponderCapability(Base):
    __tablename__ = "responder_capabilities"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    responder_id = Column(String, ForeignKey("responders.id"), nullable=False)
    capability = Column(Enum(CapabilityType), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    responder = relationship("Responder", back_populates="capabilities")
