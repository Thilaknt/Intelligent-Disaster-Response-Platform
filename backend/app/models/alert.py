import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, Enum, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

class AlertType(str, enum.Enum):
    FLOOD_WARNING = "FLOOD_WARNING"
    FIRE_WARNING = "FIRE_WARNING"
    LANDSLIDE_WARNING = "LANDSLIDE_WARNING"
    CYCLONE_WARNING = "CYCLONE_WARNING"
    EARTHQUAKE_WARNING = "EARTHQUAKE_WARNING"
    GENERAL_EMERGENCY = "GENERAL_EMERGENCY"
    PREPAREDNESS_NOTICE = "PREPAREDNESS_NOTICE"

class AlertSeverity(str, enum.Enum):
    INFO = "INFO"
    ADVISORY = "ADVISORY"
    WARNING = "WARNING"
    CRITICAL = "CRITICAL"

class AlertScope(str, enum.Enum):
    GLOBAL = "GLOBAL"
    RISK_ZONE = "RISK_ZONE"
    AREA = "AREA"

class AlertStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    ACTIVE = "ACTIVE"
    EXPIRED = "EXPIRED"
    CANCELLED = "CANCELLED"

class Alert(Base):
    __tablename__ = "alerts"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    
    alert_type = Column(Enum(AlertType), default=AlertType.GENERAL_EMERGENCY, nullable=False)
    severity = Column(Enum(AlertSeverity), default=AlertSeverity.ADVISORY, nullable=False)
    target_scope = Column(Enum(AlertScope), default=AlertScope.GLOBAL, nullable=False)
    
    risk_zone_id = Column(String, ForeignKey("risk_zones.id"), nullable=True)
    target_latitude = Column(Float, nullable=True)
    target_longitude = Column(Float, nullable=True)
    target_radius_km = Column(Float, nullable=True)
    
    status = Column(Enum(AlertStatus), default=AlertStatus.DRAFT, nullable=False)
    created_by = Column(String, ForeignKey("users.id"), nullable=True)
    
    issued_at = Column(DateTime, nullable=True)
    expires_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    risk_zone = relationship("RiskZone", foreign_keys=[risk_zone_id])
    creator = relationship("User", foreign_keys=[created_by])
