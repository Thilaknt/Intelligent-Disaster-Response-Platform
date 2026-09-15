import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, Enum, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

class ContributorVerification(str, enum.Enum):
    UNVERIFIED = "UNVERIFIED"
    VERIFIED = "VERIFIED"
    SUSPENDED = "SUSPENDED"

class ContributionType(str, enum.Enum):
    EVACUATION_ASSISTANCE = "EVACUATION_ASSISTANCE"
    FIRST_AID = "FIRST_AID"
    SEARCH_ASSISTANCE = "SEARCH_ASSISTANCE"
    RESCUE_ASSISTANCE = "RESCUE_ASSISTANCE"
    RELIEF_DISTRIBUTION = "RELIEF_DISTRIBUTION"
    INFORMATION_SUPPORT = "INFORMATION_SUPPORT"
    OTHER = "OTHER"

class CommunityContributor(Base):
    __tablename__ = "community_contributors"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    contributor_code = Column(String, nullable=False, unique=True, index=True) # e.g. RC-000001
    name = Column(String, nullable=False, index=True)
    phone = Column(String, nullable=True, index=True)
    email = Column(String, nullable=True, index=True)
    
    verification_status = Column(Enum(ContributorVerification), default=ContributorVerification.UNVERIFIED, nullable=False)
    total_contributions = Column(Integer, default=0, nullable=False)
    total_incidents_helped = Column(Integer, default=0, nullable=False)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    contributions = relationship("Contribution", back_populates="contributor", cascade="all, delete-orphan")

class Contribution(Base):
    __tablename__ = "contributions"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    contributor_id = Column(String, ForeignKey("community_contributors.id"), nullable=False)
    incident_id = Column(String, ForeignKey("incidents.id"), nullable=False)
    
    contribution_type = Column(Enum(ContributionType), default=ContributionType.RESCUE_ASSISTANCE, nullable=False)
    description = Column(Text, nullable=False)
    people_assisted = Column(Integer, nullable=True)
    verified_by = Column(String, ForeignKey("users.id"), nullable=True)
    points_awarded = Column(Integer, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    contributor = relationship("CommunityContributor", back_populates="contributions")
    incident = relationship("Incident")
    verifier = relationship("User", foreign_keys=[verified_by])
