import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, Enum, ForeignKey
from app.core.database import Base

class ResourceRequestStatus(str, enum.Enum):
    REQUESTED = "REQUESTED"
    PARTIALLY_FULFILLED = "PARTIALLY_FULFILLED"
    FULFILLED = "FULFILLED"
    CANCELLED = "CANCELLED"

class ResourceRequest(Base):
    __tablename__ = "resource_requests"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    incident_id = Column(String, ForeignKey("incidents.id"), nullable=False)
    resource_type = Column(String, nullable=False) # e.g. FIRE_ENGINE, AMBULANCE, RELIEF_KIT
    quantity = Column(Integer, default=1, nullable=False)
    priority = Column(String, default="P1", nullable=False)
    status = Column(Enum(ResourceRequestStatus), default=ResourceRequestStatus.REQUESTED, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    fulfilled_at = Column(DateTime, nullable=True)
