import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Integer, DateTime, Enum, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

class IncidentType(str, enum.Enum):
    FIRE = "FIRE"
    FLOOD = "FLOOD"
    EARTHQUAKE = "EARTHQUAKE"
    LANDSLIDE = "LANDSLIDE"
    ROAD_ACCIDENT = "ROAD_ACCIDENT"
    BUILDING_COLLAPSE = "BUILDING_COLLAPSE"
    CYCLONE = "CYCLONE"
    STORM = "STORM"
    MEDICAL = "MEDICAL"
    MISSING_PERSON = "MISSING_PERSON"
    OTHER = "OTHER"

class IncidentSeverity(str, enum.Enum):
    P1_CRITICAL = "P1_CRITICAL"
    P2_HIGH = "P2_HIGH"
    P3_MODERATE = "P3_MODERATE"
    P4_LOW = "P4_LOW"

class IncidentStatus(str, enum.Enum):
    REPORTED = "REPORTED"
    STRUCTURED = "STRUCTURED"
    ASSESSING = "ASSESSING"
    COORDINATING = "COORDINATING"
    AWAITING_RESPONSE = "AWAITING_RESPONSE"
    ASSIGNED = "ASSIGNED"
    ACCEPTED = "ACCEPTED"
    EN_ROUTE = "EN_ROUTE"
    ARRIVED = "ARRIVED"
    RESPONDING = "RESPONDING"
    RESOLVED = "RESOLVED"
    CLOSED = "CLOSED"
    CANCELLED = "CANCELLED"

class IncidentSource(str, enum.Enum):
    SOS = "SOS"
    TEXT = "TEXT"
    VOICE = "VOICE"
    IMAGE = "IMAGE"
    VIDEO = "VIDEO"
    MEDIA = "MEDIA"
    MULTIMODAL = "MULTIMODAL"
    MANUAL = "MANUAL"

class Incident(Base):
    __tablename__ = "incidents"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    public_incident_id = Column(String, nullable=False, unique=True, default="INC-2026-000124")
    reported_by_user_id = Column(String, ForeignKey("users.id"), nullable=True)

    title = Column(String, nullable=False, default="Emergency Incident")
    incident_type = Column(Enum(IncidentType), default=IncidentType.FIRE, nullable=False)
    description = Column(Text, nullable=False)

    severity = Column(Enum(IncidentSeverity), default=IncidentSeverity.P1_CRITICAL, nullable=False)
    severity_confidence = Column(Float, nullable=True)
    status = Column(Enum(IncidentStatus), default=IncidentStatus.AWAITING_RESPONSE, nullable=False)
    source = Column(Enum(IncidentSource), default=IncidentSource.SOS, nullable=False)

    location_name = Column(String, nullable=False, default="Tiptur Sector")
    latitude = Column(Float, nullable=False, default=13.2625)
    longitude = Column(Float, nullable=False, default=76.4788)
    location_accuracy = Column(Float, default=18.0) # Accuracy in meters

    voice_transcript = Column(Text, nullable=True)
    distance_km = Column(Float, default=2.4)
    capability_match_score = Column(Integer, default=95)

    client_incident_id = Column(String(64), nullable=True, unique=True, index=True)
    ai_analysis_status = Column(String(32), default="PENDING", nullable=True) # PENDING, COMPLETED, UNAVAILABLE
    ai_analysis_data = Column(Text, nullable=True) # JSON serialized observations, risk factors, recommendations

    reported_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    media_items = relationship("IncidentMedia", back_populates="incident", cascade="all, delete-orphan")
    ai_analyses = relationship("AIAnalysis", back_populates="incident", cascade="all, delete-orphan")
    assignments = relationship("Assignment", back_populates="incident", cascade="all, delete-orphan")
    reporter = relationship("User", foreign_keys=[reported_by_user_id])


class IncidentMedia(Base):
    __tablename__ = "incident_media"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    incident_id = Column(String, ForeignKey("incidents.id"), nullable=False)
    media_type = Column(String, nullable=False) # e.g. image, video
    object_key = Column(String, nullable=False)
    original_filename = Column(String, nullable=False)
    mime_type = Column(String, nullable=False)
    file_size = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    incident = relationship("Incident", back_populates="media_items")


class AIAnalysis(Base):
    __tablename__ = "ai_analyses"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    incident_id = Column(String, ForeignKey("incidents.id"), nullable=False)
    model_name = Column(String, nullable=True, default="ResQ-Vision-v1")
    model_version = Column(String, nullable=True, default="1.0.0")
    incident_type = Column(String, nullable=True)
    severity = Column(String, nullable=True)
    confidence = Column(Float, nullable=True)
    people_affected = Column(Integer, nullable=True)
    raw_output_reference = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    incident = relationship("Incident", back_populates="ai_analyses")
