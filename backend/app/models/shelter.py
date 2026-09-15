import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Integer, DateTime, Enum, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

class ShelterStatus(str, enum.Enum):
    OPERATIONAL = "OPERATIONAL"
    STANDBY = "STANDBY"
    FULL = "FULL"
    CLOSED = "CLOSED"

class PrePositionedResourceStatus(str, enum.Enum):
    PRE_POSITIONED = "PRE_POSITIONED"
    IN_TRANSIT = "IN_TRANSIT"
    DEPLOYED = "DEPLOYED"
    MAINTENANCE = "MAINTENANCE"

class EvacuationShelter(Base):
    __tablename__ = "evacuation_shelters"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False)
    shelter_type = Column(String, nullable=False, default="COMMUNITY_HALL") # HIGH_SCHOOL, STADIUM, COMMUNITY_HALL, RELIEF_CAMP
    capacity = Column(Integer, nullable=False, default=100)
    current_occupancy = Column(Integer, nullable=False, default=0)
    
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    address = Column(String, nullable=True)
    
    status = Column(Enum(ShelterStatus), default=ShelterStatus.STANDBY, nullable=False)
    contact_phone = Column(String, nullable=True)
    facilities = Column(Text, nullable=True) # JSON string: e.g. ["food", "medical", "generator", "water"]
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    resources = relationship("PrePositionedResource", back_populates="shelter", cascade="all, delete-orphan")

class PrePositionedResource(Base):
    __tablename__ = "prepositioned_resources"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    shelter_id = Column(String, ForeignKey("evacuation_shelters.id"), nullable=True)
    risk_zone_id = Column(String, ForeignKey("risk_zones.id"), nullable=True)
    agency_id = Column(String, ForeignKey("agencies.id"), nullable=True)
    
    resource_name = Column(String, nullable=False)
    resource_category = Column(String, nullable=False, default="GENERAL") # DEWATERING_PUMP, SANDBAGS, RESCUE_BOAT, MEDICAL_KIT, GENERATOR
    quantity = Column(Integer, nullable=False, default=1)
    unit = Column(String, nullable=False, default="units")
    
    status = Column(Enum(PrePositionedResourceStatus), default=PrePositionedResourceStatus.PRE_POSITIONED, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    shelter = relationship("EvacuationShelter", back_populates="resources")
    risk_zone = relationship("RiskZone", foreign_keys=[risk_zone_id])
    agency = relationship("Agency", foreign_keys=[agency_id])
