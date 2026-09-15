import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, Enum, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class VehicleStatus(str, enum.Enum):
    AVAILABLE = "AVAILABLE"
    ASSIGNED = "ASSIGNED"
    RESPONDING = "RESPONDING"
    MAINTENANCE = "MAINTENANCE"
    OFFLINE = "OFFLINE"

class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    agency_id = Column(String, ForeignKey("agencies.id"), nullable=False)
    vehicle_code = Column(String, nullable=False)
    vehicle_name = Column(String, nullable=False)
    vehicle_type = Column(String, nullable=False) # e.g. Heavy Pumper, ALS Ambulance
    status = Column(Enum(VehicleStatus), default=VehicleStatus.AVAILABLE, nullable=False)
    capacity = Column(String, default="6 Crew + 3000L Water")
    equipment_summary = Column(String, default="SCBA, Hydraulic Cutters, Thermal Camera")
    current_assignment = Column(String, nullable=True)

    latitude = Column(Float, nullable=False, default=13.2625)
    longitude = Column(Float, nullable=False, default=76.4788)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    agency = relationship("Agency", back_populates="vehicles")
