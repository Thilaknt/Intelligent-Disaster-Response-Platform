import logging
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.models.notification import Notification, NotificationChannel
from app.schemas.notification import NotificationCreate, NotificationResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/notifications", tags=["Notifications Foundation"])

@router.get("", response_model=List[NotificationResponse])
def list_notifications(
    recipient_user_id: Optional[str] = Query(None, description="Filter by recipient user ID"),
    agency_id: Optional[str] = Query(None, description="Filter by agency ID"),
    channel: Optional[str] = Query(None, description="Filter by channel: IN_APP or SMS"),
    role: Optional[str] = Query(None, description="Role: ADMIN, AGENCY, RESPONDER"),
    unread_only: bool = Query(False, description="Filter unread notifications only"),
    db: Session = Depends(get_db)
):
    """
    List notifications for an authenticated responder, agency, or administrator.
    """
    q = db.query(Notification)
    if recipient_user_id:
        q = q.filter(Notification.recipient_user_id == recipient_user_id)
    if agency_id:
        q = q.filter(Notification.agency_id == agency_id)
    if channel:
        q = q.filter(Notification.channel == channel)
    if unread_only:
        q = q.filter(Notification.is_read == False)
    return q.order_by(Notification.created_at.desc()).limit(150).all()

@router.post("", response_model=NotificationResponse, status_code=status.HTTP_201_CREATED)
def create_notification(payload: NotificationCreate, db: Session = Depends(get_db)):
    """
    Dispatch a notification to a responder, agency, or administrator.
    """
    notif = Notification(
        recipient_user_id=payload.recipient_user_id,
        agency_id=payload.agency_id,
        incident_id=payload.incident_id,
        assignment_id=payload.assignment_id,
        channel=payload.channel,
        delivery_status=payload.delivery_status,
        phone_number=payload.phone_number,
        provider_message_id=payload.provider_message_id,
        notification_type=payload.notification_type,
        title=payload.title,
        message=payload.message,
        meta_data=payload.meta_data,
    )
    db.add(notif)
    db.commit()
    db.refresh(notif)
    return notif

@router.patch("/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, db: Session = Depends(get_db)):
    """
    Acknowledge/mark a single notification as read.
    """
    notif = db.query(Notification).filter(Notification.id == notification_id).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return notif

@router.post("/mark-all-read")
def mark_all_notifications_read(
    recipient_user_id: Optional[str] = Query(None),
    agency_id: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """
    Mark all unread notifications as read for a given user or agency.
    """
    q = db.query(Notification).filter(Notification.is_read == False)
    if recipient_user_id:
        q = q.filter(Notification.recipient_user_id == recipient_user_id)
    if agency_id:
        q = q.filter(Notification.agency_id == agency_id)
    
    updated_count = q.update({"is_read": True}, synchronize_session=False)
    db.commit()
    return {"status": "success", "marked_read_count": updated_count}
