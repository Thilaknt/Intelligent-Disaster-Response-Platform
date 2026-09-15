import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime, Enum, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

class NotificationType(str, enum.Enum):
    INCIDENT_NEARBY = "INCIDENT_NEARBY"
    INCIDENT_ASSIGNED = "INCIDENT_ASSIGNED"
    ASSIGNMENT_UPDATED = "ASSIGNMENT_UPDATED"
    ADMIN_ALERT = "ADMIN_ALERT"
    AGENCY_ALERT = "AGENCY_ALERT"
    SYSTEM = "SYSTEM"
    OTHER = "OTHER"

class NotificationChannel(str, enum.Enum):
    IN_APP = "IN_APP"
    SMS = "SMS"

class NotificationDeliveryStatus(str, enum.Enum):
    DELIVERED = "DELIVERED"
    DEMO_QUEUED = "DEMO_QUEUED"
    PENDING = "PENDING"
    SENT = "SENT"
    FAILED = "FAILED"

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    recipient_user_id = Column(String, ForeignKey("users.id"), nullable=True)
    agency_id = Column(String, ForeignKey("agencies.id"), nullable=True)
    incident_id = Column(String, ForeignKey("incidents.id"), nullable=True)
    assignment_id = Column(String, ForeignKey("assignments.id"), nullable=True)
    
    channel = Column(Enum(NotificationChannel), default=NotificationChannel.IN_APP, nullable=False)
    delivery_status = Column(Enum(NotificationDeliveryStatus), default=NotificationDeliveryStatus.DELIVERED, nullable=False)
    phone_number = Column(String(50), nullable=True)
    provider_message_id = Column(String(100), nullable=True)
    
    notification_type = Column(Enum(NotificationType), default=NotificationType.SYSTEM, nullable=False)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    meta_data = Column(Text, nullable=True)
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    recipient = relationship("User", foreign_keys=[recipient_user_id])
    agency = relationship("Agency", foreign_keys=[agency_id])
    incident = relationship("Incident", foreign_keys=[incident_id])
    assignment = relationship("Assignment", foreign_keys=[assignment_id])
