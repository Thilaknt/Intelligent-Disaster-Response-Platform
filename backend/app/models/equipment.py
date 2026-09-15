import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Boolean, DateTime, Enum, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class EquipmentStatus(str, enum.Enum):
    AVAILABLE = "AVAILABLE"
    LOW = "LOW"
    UNAVAILABLE = "UNAVAILABLE"

class Equipment(Base):
    __tablename__ = "equipment"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    agency_id = Column(String, ForeignKey("agencies.id"), nullable=False)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False)
    total_quantity = Column(Integer, default=10, nullable=False)
    available_quantity = Column(Integer, default=8, nullable=False)
    min_threshold = Column(Integer, default=3, nullable=False)
    unit_label = Column(String, default="Units")
    is_low_stock = Column(Boolean, default=False, nullable=False)
    status = Column(Enum(EquipmentStatus), default=EquipmentStatus.AVAILABLE, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    agency = relationship("Agency", back_populates="equipment")
