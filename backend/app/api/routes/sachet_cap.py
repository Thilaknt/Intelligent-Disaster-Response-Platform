import json
import logging
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from app.core.database import get_db
from app.core.config import settings
from app.core.websocket import websocket_manager
from app.services.cap_service import fetch_external_sachet_alerts
from app.models.alert import Alert, AlertType, AlertSeverity, AlertScope, AlertStatus
from app.models.user import User, UserRole
from app.models.audit_log import AuditLog
from app.models.notification import (
    Notification,
    NotificationType,
    NotificationChannel,
    NotificationDeliveryStatus
)
from app.schemas.alert import AlertResponse
from app.api.routes.assignments import get_optional_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/alerts", tags=["SACHET / CAP Alert Intelligence"])

class CapIngestPayload(BaseModel):
    identifier: str = Field(..., example="CAP-NDMA-2026-KAR-0841")
    headline: str = Field(..., example="Red Alert: Heavy to Very Heavy Rainfall expected in Tumakuru & Hassan Districts")
    description: str = Field(..., example="Continuous torrential rainfall recorded over Tiptur...")
    event: str = Field(default="GENERAL_EMERGENCY", example="HEAVY RAINFALL & FLASH FLOOD WARNING")
    severity: str = Field(default="WARNING", example="Severe")
    urgency: str = Field(default="Immediate", example="Immediate")
    area_desc: Optional[str] = Field(default="Tiptur Region", example="Tiptur, Hiriyur")

def _enforce_admin_authorization(current_user: Optional[User], x_user_role: Optional[str]):
    role = current_user.role if current_user else x_user_role
    if role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Only administrative authorities can ingest external SACHET / CAP alerts into published emergency alerts."
        )

def _map_cap_severity(cap_sev: str) -> AlertSeverity:
    cap_sev_upper = cap_sev.upper()
    if "EXTREME" in cap_sev_upper or "SEVERE" in cap_sev_upper:
        return AlertSeverity.CRITICAL
    elif "MODERATE" in cap_sev_upper:
        return AlertSeverity.WARNING
    elif "MINOR" in cap_sev_upper:
        return AlertSeverity.ADVISORY
    return AlertSeverity.INFO

def _map_cap_event_type(event_str: str) -> AlertType:
    ev_upper = event_str.upper()
    if "FLOOD" in ev_upper or "RAIN" in ev_upper or "WATER" in ev_upper:
        return AlertType.FLOOD_WARNING
    elif "FIRE" in ev_upper:
        return AlertType.FIRE_WARNING
    elif "SLIDE" in ev_upper:
        return AlertType.LANDSLIDE_WARNING
    elif "CYCLONE" in ev_upper or "WIND" in ev_upper or "STORM" in ev_upper:
        return AlertType.CYCLONE_WARNING
    elif "QUAKE" in ev_upper:
        return AlertType.EARTHQUAKE_WARNING
    return AlertType.GENERAL_EMERGENCY

@router.get("/external-sachet", response_model=List[Dict[str, Any]])
def get_external_sachet_alerts(db: Session = Depends(get_db)):
    """
    Returns official SACHET / CAP v1.2 external alert feed.
    Cross-checks existing ResQ AI database alerts to set imported=True if ingested.
    """
    feeds = fetch_external_sachet_alerts()
    existing_titles = {a.title for a in db.query(Alert.title).all()}
    
    result = []
    for alert in feeds:
        item = dict(alert)
        # Mark imported if title matches existing alert
        if item.get("headline") in existing_titles or item.get("identifier") in existing_titles:
            item["imported"] = True
        result.append(item)
    return result

@router.post("/ingest-cap", response_model=AlertResponse, status_code=status.HTTP_201_CREATED)
async def ingest_cap_alert(
    payload: CapIngestPayload,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """
    HUMAN-CONTROLLED SACHET / CAP INGESTION:
    Ingests an external official CAP v1.2 alert into a published ResQ AI Emergency Alert.
    Sets status=ACTIVE, creates in-app notification, queues demo SMS, and broadcasts via WebSocket.
    """
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    sev = _map_cap_severity(payload.severity)
    atype = _map_cap_event_type(payload.event)

    now_ts = datetime.utcnow()
    expires_ts = now_ts + timedelta(hours=24)

    alert = Alert(
        title=payload.headline,
        message=f"[SACHET/CAP OFFICIAL ALERT - Ref: {payload.identifier}]\n\n{payload.description}\n\nAFFECTED AREA: {payload.area_desc}",
        alert_type=atype,
        severity=sev,
        target_scope=AlertScope.GLOBAL,
        target_latitude=13.2650,
        target_longitude=76.4760,
        target_radius_km=25.0,
        status=AlertStatus.ACTIVE,
        created_by=actor_id,
        issued_at=now_ts,
        expires_at=expires_ts
    )
    db.add(alert)

    # In-app Notification for Admin
    admin_user = db.query(User).filter(User.role == UserRole.ADMIN).first()
    if admin_user:
        db.add(Notification(
            recipient_user_id=admin_user.id,
            channel=NotificationChannel.IN_APP,
            delivery_status=NotificationDeliveryStatus.DELIVERED,
            notification_type=NotificationType.ADMIN_ALERT,
            title=f"🚨 SACHET CAP ALERT IMPORTED & PUBLISHED: {alert.title}",
            message=alert.message,
        ))

    # Demo SMS Queueing (Non-blocking)
    admin_phone = admin_user.phone if admin_user and admin_user.phone else settings.ADMIN_CONTACT_PHONE
    if admin_phone:
        db.add(Notification(
            recipient_user_id=admin_user.id if admin_user else None,
            channel=NotificationChannel.SMS,
            delivery_status=NotificationDeliveryStatus.DEMO_QUEUED,
            phone_number=admin_phone,
            notification_type=NotificationType.ADMIN_ALERT,
            title=f"[SACHET CAP IMPORT] {alert.title}",
            message=f"Official CAP Alert {payload.identifier} ingested and active.",
        ))

    # Audit Log
    audit = AuditLog(
        actor_user_id=actor_id,
        action="ALERT_INGESTED_FROM_SACHET_CAP",
        entity_type="Alert",
        entity_id=alert.id,
        details=f"Admin imported official SACHET/CAP alert '{payload.identifier}' into active ResQ AI alert",
        meta_data=json.dumps({
            "cap_identifier": payload.identifier,
            "headline": payload.headline,
            "severity": sev.value,
            "alert_type": atype.value,
            "issued_at": now_ts.isoformat(),
        })
    )
    db.add(audit)

    db.commit()
    db.refresh(alert)

    # WebSocket Broadcast
    try:
        await websocket_manager.broadcast({
            "event": "alert.published",
            "timestamp": now_ts.isoformat(),
            "alert": {
                "id": alert.id,
                "title": alert.title,
                "message": alert.message,
                "alert_type": alert.alert_type.value,
                "severity": alert.severity.value,
                "status": alert.status.value,
                "created_at": alert.created_at.isoformat()
            }
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on sachet.cap.ingested: {ws_err}")

    risk_zone_name = alert.risk_zone.name if alert.risk_zone else None
    return AlertResponse(
        id=alert.id,
        title=alert.title,
        message=alert.message,
        alert_type=alert.alert_type,
        severity=alert.severity,
        target_scope=alert.target_scope,
        risk_zone_id=alert.risk_zone_id,
        target_latitude=alert.target_latitude,
        target_longitude=alert.target_longitude,
        target_radius_km=alert.target_radius_km,
        status=alert.status,
        created_by=alert.created_by,
        issued_at=alert.issued_at,
        expires_at=alert.expires_at,
        created_at=alert.created_at,
        updated_at=alert.updated_at,
        risk_zone_name=risk_zone_name,
    )
