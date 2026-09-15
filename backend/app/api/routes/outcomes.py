import json
import logging
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.websocket import websocket_manager
from app.models.incident import Incident, IncidentStatus
from app.models.incident_outcome import IncidentOutcome
from app.models.assignment import Assignment, AssignmentStatus
from app.models.responder import Responder, ResponderAvailability
from app.models.audit_log import AuditLog
from app.models.user import User, UserRole
from app.models.notification import (
    Notification,
    NotificationType,
    NotificationChannel,
    NotificationDeliveryStatus
)
from app.schemas.outcome import IncidentOutcomeCreate, IncidentOutcomeResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/incidents", tags=["Incident Outcomes & Rescue History"])

@router.post("/{incident_id}/outcome", response_model=IncidentOutcomeResponse, status_code=status.HTTP_201_CREATED)
async def record_incident_outcome(incident_id: str, payload: IncidentOutcomeCreate, db: Session = Depends(get_db)):
    """
    Record incident resolution outcome metrics (rescued, evacuated, injured, fatalities)
    and mark the incident and its active assignments as RESOLVED.
    """
    incident = db.query(Incident).filter(
        (Incident.id == incident_id) | (Incident.public_incident_id == incident_id)
    ).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    existing = db.query(IncidentOutcome).filter(IncidentOutcome.incident_id == incident.id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Outcome for this incident has already been recorded")

    now_ts = datetime.utcnow()

    outcome = IncidentOutcome(
        incident_id=incident.id,
        people_rescued=payload.people_rescued,
        people_evacuated=payload.people_evacuated,
        people_injured=payload.people_injured,
        people_transported=payload.people_transported,
        fatalities=payload.fatalities,
        resolution_summary=payload.resolution_summary,
        closed_by=payload.closed_by,
        closed_at=now_ts,
    )
    db.add(outcome)

    # 1. Mark incident resolved
    incident.status = IncidentStatus.RESOLVED
    incident.updated_at = now_ts

    # 2. Synchronize active assignments to RESOLVED / COMPLETED
    active_assignments = db.query(Assignment).filter(
        Assignment.incident_id == incident.id,
        Assignment.status.in_([
            AssignmentStatus.ASSIGNED,
            AssignmentStatus.OFFERED,
            AssignmentStatus.PENDING,
            AssignmentStatus.ACCEPTED,
            AssignmentStatus.EN_ROUTE,
            AssignmentStatus.ARRIVED,
            AssignmentStatus.RESPONDING,
        ])
    ).all()

    for assign in active_assignments:
        assign.status = AssignmentStatus.RESOLVED
        assign.completed_at = now_ts
        if assign.responder_id:
            resp = db.query(Responder).filter(Responder.id == assign.responder_id).first()
            if resp:
                resp.availability_status = ResponderAvailability.AVAILABLE

    # 3. Create AuditLog entries
    audit = AuditLog(
        actor_user_id=payload.closed_by,
        action="INCIDENT_RESOLVED",
        entity_type="Incident",
        entity_id=incident.id,
        details=f"Incident {incident.public_incident_id} resolved. Rescued: {payload.people_rescued}, Evacuated: {payload.people_evacuated}. Summary: {payload.resolution_summary}",
        meta_data=json.dumps({
            "incident_id": incident.public_incident_id,
            "fatalities": payload.fatalities,
            "injured": payload.people_injured,
            "rescued": payload.people_rescued,
            "evacuated": payload.people_evacuated,
            "timestamp": now_ts.isoformat()
        })
    )
    db.add(audit)

    # Backward compatibility audit action
    db.add(AuditLog(
        actor_user_id=payload.closed_by,
        action="INCIDENT_CLOSED",
        entity_type="Incident",
        entity_id=incident.id,
        details=f"Incident {incident.public_incident_id} closed.",
        meta_data=f'{{"fatalities": {payload.fatalities}, "injured": {payload.people_injured}}}'
    ))

    # 4. Notifications for Admin & Operational Users
    try:
        admin_user = db.query(User).filter(User.role == UserRole.ADMIN).first()
        if admin_user:
            db.add(Notification(
                recipient_user_id=admin_user.id,
                incident_id=incident.id,
                channel=NotificationChannel.IN_APP,
                delivery_status=NotificationDeliveryStatus.DELIVERED,
                notification_type=NotificationType.ADMIN_ALERT,
                title="Incident Resolved",
                message=f"Incident {incident.public_incident_id} has been resolved. Rescued: {payload.people_rescued}, Evacuated: {payload.people_evacuated}.",
            ))
    except Exception as notif_err:
        logger.warning(f"Outcome notification error: {notif_err}")

    db.commit()
    db.refresh(outcome)

    # 5. Broadcast WebSocket event
    try:
        await websocket_manager.broadcast({
            "event": "incident.resolved",
            "timestamp": now_ts.isoformat(),
            "incident": {
                "id": incident.public_incident_id,
                "public_incident_id": incident.public_incident_id,
                "status": incident.status.value,
                "outcome": {
                    "people_rescued": payload.people_rescued,
                    "people_evacuated": payload.people_evacuated,
                    "people_injured": payload.people_injured,
                    "fatalities": payload.fatalities,
                    "resolution_summary": payload.resolution_summary,
                }
            }
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on incident.resolved: {ws_err}")

    return outcome

@router.get("/{incident_id}/outcome", response_model=IncidentOutcomeResponse)
def get_incident_outcome(incident_id: str, db: Session = Depends(get_db)):
    incident = db.query(Incident).filter(
        (Incident.id == incident_id) | (Incident.public_incident_id == incident_id)
    ).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    outcome = db.query(IncidentOutcome).filter(IncidentOutcome.incident_id == incident.id).first()
    if not outcome:
        raise HTTPException(status_code=404, detail="No outcome recorded for this incident yet")
    return outcome
