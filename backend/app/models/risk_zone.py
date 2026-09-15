import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Boolean, DateTime, Enum, Text
from app.core.database import Base

class RiskType(str, enum.Enum):
    FLOOD = "FLOOD"
    FIRE = "FIRE"
    LANDSLIDE = "LANDSLIDE"
    CYCLONE = "CYCLONE"
    EARTHQUAKE = "EARTHQUAKE"
    INDUSTRIAL = "INDUSTRIAL"
    MULTI_HAZARD = "MULTI_HAZARD"

class RiskSeverity(str, enum.Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

class RiskZone(Base):
    __tablename__ = "risk_zones"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False)
    risk_type = Column(Enum(RiskType), default=RiskType.MULTI_HAZARD, nullable=False)
    severity = Column(Enum(RiskSeverity), default=RiskSeverity.MODERATE, nullable=False)
    
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    radius_km = Column(Float, default=2.5, nullable=False)
    geometry_geojson = Column(Text, nullable=True)
    
    description = Column(Text, nullable=True)
    active = Column(Boolean, default=True, nullable=False)
    source = Column(String, default="DEMO / SIMULATED RISK ZONE", nullable=False)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
