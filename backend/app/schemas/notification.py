from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import Optional
from app.models.notification import NotificationType, NotificationChannel, NotificationDeliveryStatus

class NotificationBase(BaseModel):
    recipient_user_id: Optional[str] = None
    agency_id: Optional[str] = None
    incident_id: Optional[str] = None
    assignment_id: Optional[str] = None
    channel: NotificationChannel = NotificationChannel.IN_APP
    delivery_status: NotificationDeliveryStatus = NotificationDeliveryStatus.DELIVERED
    phone_number: Optional[str] = None
    provider_message_id: Optional[str] = None
    notification_type: NotificationType = NotificationType.SYSTEM
    title: str
    message: str
    meta_data: Optional[str] = None

class NotificationCreate(NotificationBase):
    pass

class NotificationResponse(NotificationBase):
    id: str
    is_read: bool
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)
