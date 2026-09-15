import json
import logging
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Header, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.config import settings
from app.core.websocket import websocket_manager
from app.models.alert import Alert, AlertType, AlertSeverity, AlertScope, AlertStatus
from app.models.risk_zone import RiskZone
from app.models.user import User, UserRole
from app.models.audit_log import AuditLog
from app.models.notification import (
    Notification,
    NotificationType,
    NotificationChannel,
    NotificationDeliveryStatus
)
from app.schemas.alert import AlertCreate, AlertUpdate, AlertResponse
from app.api.routes.assignments import get_optional_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/alerts", tags=["Early Warning & Emergency Alerts"])

def _enforce_admin_authorization(current_user: Optional[User], x_user_role: Optional[str]):
    role = current_user.role if current_user else x_user_role
    if role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Only administrative authorities can create, publish, or cancel official emergency alerts."
        )

def _format_alert_response(alert: Alert) -> AlertResponse:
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

@router.get("", response_model=List[AlertResponse])
def list_alerts(
    status_filter: Optional[AlertStatus] = Query(None),
    severity: Optional[AlertSeverity] = Query(None),
    alert_type: Optional[AlertType] = Query(None),
    target_scope: Optional[AlertScope] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Alert)
    if status_filter:
        query = query.filter(Alert.status == status_filter)
    if severity:
        query = query.filter(Alert.severity == severity)
    if alert_type:
        query = query.filter(Alert.alert_type == alert_type)
    if target_scope:
        query = query.filter(Alert.target_scope == target_scope)

    alerts = query.order_by(Alert.created_at.desc()).all()
    return [_format_alert_response(a) for a in alerts]

@router.get("/{alert_id}", response_model=AlertResponse)
def get_alert(alert_id: str, db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail=f"Alert '{alert_id}' not found")
    return _format_alert_response(alert)

@router.post("", response_model=AlertResponse, status_code=status.HTTP_201_CREATED)
async def create_alert(
    payload: AlertCreate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    # Resolve risk zone coordinates if risk_zone_id is passed
    target_lat = payload.target_latitude
    target_lng = payload.target_longitude
    target_rad = payload.target_radius_km

    if payload.risk_zone_id:
        rz = db.query(RiskZone).filter(RiskZone.id == payload.risk_zone_id).first()
        if rz:
            if target_lat is None: target_lat = rz.latitude
            if target_lng is None: target_lng = rz.longitude
            if target_rad is None: target_rad = rz.radius_km

    alert = Alert(
        title=payload.title,
        message=payload.message,
        alert_type=payload.alert_type,
        severity=payload.severity,
        target_scope=payload.target_scope,
        risk_zone_id=payload.risk_zone_id,
        target_latitude=target_lat,
        target_longitude=target_lng,
        target_radius_km=target_rad,
        status=payload.status or AlertStatus.DRAFT,
        expires_at=payload.expires_at,
        created_by=actor_id,
    )
    db.add(alert)

    audit = AuditLog(
        actor_user_id=actor_id,
        action="ALERT_CREATED",
        entity_type="Alert",
        entity_id=alert.id,
        details=f"Created emergency alert draft '{alert.title}' (Type: {alert.alert_type.value}, Severity: {alert.severity.value})",
        meta_data=json.dumps({"title": alert.title, "alert_type": alert.alert_type.value, "status": alert.status.value})
    )
    db.add(audit)

    db.commit()
    db.refresh(alert)

    try:
        await websocket_manager.broadcast({
            "event": "alert.created",
            "timestamp": datetime.utcnow().isoformat(),
            "alert": {"id": alert.id, "title": alert.title, "status": alert.status.value}
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on alert.created: {ws_err}")

    return _format_alert_response(alert)

@router.patch("/{alert_id}", response_model=AlertResponse)
async def update_alert(
    alert_id: str,
    payload: AlertUpdate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail=f"Alert '{alert_id}' not found")

    update_data = payload.dict(exclude_unset=True)
    for k, v in update_data.items():
        setattr(alert, k, v)
    alert.updated_at = datetime.utcnow()

    audit = AuditLog(
        actor_user_id=actor_id,
        action="ALERT_UPDATED",
        entity_type="Alert",
        entity_id=alert.id,
        details=f"Updated alert '{alert.title}'",
        meta_data=json.dumps(update_data, default=str)
    )
    db.add(audit)

    db.commit()
    db.refresh(alert)

    return _format_alert_response(alert)

@router.post("/{alert_id}/publish", response_model=AlertResponse)
async def publish_alert(
    alert_id: str,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """
    HUMAN-CONTROLLED PUBLICATION:
    Transition draft alert to ACTIVE, set issued_at, create notifications, queue demo SMS, and broadcast WebSocket.
    """
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail=f"Alert '{alert_id}' not found")

    now_ts = datetime.utcnow()
    alert.status = AlertStatus.ACTIVE
    alert.issued_at = now_ts
    alert.updated_at = now_ts

    # 1. In-App Notifications for Admin
    admin_user = db.query(User).filter(User.role == UserRole.ADMIN).first()
    if admin_user:
        db.add(Notification(
            recipient_user_id=admin_user.id,
            channel=NotificationChannel.IN_APP,
            delivery_status=NotificationDeliveryStatus.DELIVERED,
            notification_type=NotificationType.ADMIN_ALERT,
            title=f"🚨 OFFICIAL EMERGENCY ALERT PUBLISHED: {alert.title}",
            message=alert.message,
        ))

    # 2. Demo SMS Queueing (Non-blocking)
    admin_phone = admin_user.phone if admin_user and admin_user.phone else settings.ADMIN_CONTACT_PHONE
    if admin_phone:
        db.add(Notification(
            recipient_user_id=admin_user.id if admin_user else None,
            channel=NotificationChannel.SMS,
            delivery_status=NotificationDeliveryStatus.DEMO_QUEUED,
            phone_number=admin_phone,
            notification_type=NotificationType.ADMIN_ALERT,
            title=f"[RESQ EMERGENCY BROADCAST] {alert.title}",
            message=alert.message,
        ))

    # 3. Audit Log
    audit = AuditLog(
        actor_user_id=actor_id,
        action="ALERT_PUBLISHED",
        entity_type="Alert",
        entity_id=alert.id,
        details=f"Human Admin published emergency alert '{alert.title}' (Scope: {alert.target_scope.value})",
        meta_data=json.dumps({
            "title": alert.title,
            "severity": alert.severity.value,
            "alert_type": alert.alert_type.value,
            "scope": alert.target_scope.value,
            "issued_at": now_ts.isoformat(),
        })
    )
    db.add(audit)

    db.commit()
    db.refresh(alert)

    # 4. WebSocket Broadcast
    try:
        await websocket_manager.broadcast({
            "event": "alert.published",
            "timestamp": now_ts.isoformat(),
            "alert": _format_alert_response(alert).dict(default=str)
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on alert.published: {ws_err}")

    return _format_alert_response(alert)

@router.post("/{alert_id}/cancel", response_model=AlertResponse)
async def cancel_alert(
    alert_id: str,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail=f"Alert '{alert_id}' not found")

    now_ts = datetime.utcnow()
    alert.status = AlertStatus.CANCELLED
    alert.updated_at = now_ts

    audit = AuditLog(
        actor_user_id=actor_id,
        action="ALERT_CANCELLED",
        entity_type="Alert",
        entity_id=alert.id,
        details=f"Cancelled emergency alert '{alert.title}'",
        meta_data=json.dumps({"title": alert.title, "cancelled_at": now_ts.isoformat()})
    )
    db.add(audit)

    db.commit()
    db.refresh(alert)

    try:
        await websocket_manager.broadcast({
            "event": "alert.cancelled",
            "timestamp": now_ts.isoformat(),
            "alert": {"id": alert.id, "title": alert.title, "status": alert.status.value}
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on alert.cancelled: {ws_err}")

    return _format_alert_response(alert)
