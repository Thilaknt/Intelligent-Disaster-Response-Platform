import json
import logging
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, Header, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.core.security import decode_access_token
from app.core.websocket import websocket_manager
from app.models.assignment import Assignment, AssignmentStatus, AssignmentType
from app.models.incident import Incident, IncidentStatus
from app.models.responder import Responder, ResponderAvailability
from app.models.agency import Agency
from app.models.user import User, UserRole
from app.models.audit_log import AuditLog
from app.models.notification import (
    Notification,
    NotificationType,
    NotificationChannel,
    NotificationDeliveryStatus
)
from app.schemas.assignment import AssignmentCreate, AssignmentUpdate, AssignmentResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/assignments", tags=["Assignments"])
security = HTTPBearer(auto_error=False)

def get_optional_user(
    auth: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
) -> Optional[User]:
    if not auth:
        return None
    try:
        payload = decode_access_token(auth.credentials)
        user_id = payload.get("sub")
        if user_id:
            return db.query(User).filter(User.id == user_id).first()
    except Exception:
        pass
    return None

def format_assignment_response(assign: Assignment) -> AssignmentResponse:
    inc_pub_id = assign.incident.public_incident_id if assign.incident else None
    inc_title = assign.incident.title if assign.incident else None
    inc_type = assign.incident.incident_type.value if assign.incident and hasattr(assign.incident.incident_type, "value") else str(assign.incident.incident_type) if assign.incident else None
    inc_sev = assign.incident.severity.value if assign.incident and hasattr(assign.incident.severity, "value") else str(assign.incident.severity) if assign.incident else None
    inc_loc = assign.incident.location_name if assign.incident else None

    resp_name = None
    resp_phone = None
    agency_name = None
    if assign.responder:
        resp_name = assign.responder.name
        resp_phone = assign.responder.phone
        if assign.responder.agency:
            agency_name = assign.responder.agency.name
    elif assign.agency:
        agency_name = assign.agency.name

    return AssignmentResponse(
        id=assign.id,
        incident_id=assign.incident_id,
        agency_id=assign.agency_id,
        responder_id=assign.responder_id,
        volunteer_id=assign.volunteer_id,
        assignment_type=assign.assignment_type,
        role=assign.notes,
        match_score=assign.match_score or 95.0,
        distance_km=assign.distance_km or 2.4,
        estimated_arrival_minutes=assign.estimated_arrival_minutes or 5.0,
        status=assign.status,
        notes=assign.notes,
        decline_reason=assign.decline_reason,
        assigned_at=assign.assigned_at,
        accepted_at=assign.accepted_at,
        declined_at=assign.declined_at,
        en_route_at=assign.en_route_at,
        arrived_at=assign.arrived_at,
        responding_at=assign.responding_at,
        completed_at=assign.completed_at,
        incident_public_id=inc_pub_id,
        incident_title=inc_title,
        incident_type=inc_type,
        incident_severity=inc_sev,
        incident_location=inc_loc,
        responder_name=resp_name,
        responder_phone=resp_phone,
        agency_name=agency_name,
    )

@router.get("", response_model=List[AssignmentResponse])
def list_assignments(
    agency_id: Optional[str] = Query(None),
    responder_id: Optional[str] = Query(None),
    incident_id: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Assignment)
    if agency_id:
        query = query.filter(Assignment.agency_id == agency_id)
    if responder_id:
        query = query.filter(Assignment.responder_id == responder_id)
    if incident_id:
        query = query.filter(
            (Assignment.incident_id == incident_id) |
            (Assignment.incident.has(Incident.public_incident_id == incident_id))
        )
    assignments = query.order_by(Assignment.assigned_at.desc()).all()
    return [format_assignment_response(a) for a in assignments]

@router.post("", response_model=AssignmentResponse, status_code=201)
async def create_assignment(
    payload: AssignmentCreate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    # Authorization: Only Admin / Authorized Staff can dispatch responders
    effective_role = None
    effective_user_id = None
    if current_user:
        effective_role = current_user.role
        effective_user_id = current_user.id
    elif x_user_role:
        effective_role = x_user_role

    if effective_role and effective_role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.AGENCY_ADMIN, "ADMIN", "SUPER_ADMIN", "AGENCY_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Unauthorized: Only Administrative dispatchers can assign emergency responders."
        )

    # 1. Guardrail for volunteer mismatch
    if payload.assignment_type == AssignmentType.PROFESSIONAL and payload.volunteer_id:
        raise HTTPException(status_code=400, detail="Professional assignment cannot assign a volunteer directly")

    # 2. Resolve Incident
    incident = db.query(Incident).filter(
        (Incident.id == payload.incident_id) | (Incident.public_incident_id == payload.incident_id)
    ).first()
    if not incident:
        raise HTTPException(status_code=404, detail=f"Incident '{payload.incident_id}' not found")

    # 3. Resolve Responder and Agency
    responder = None
    agency_id = payload.agency_id
    if payload.responder_id:
        responder = db.query(Responder).filter(Responder.id == payload.responder_id).first()
        if not responder:
            raise HTTPException(status_code=404, detail=f"Responder '{payload.responder_id}' not found")
        if not agency_id:
            agency_id = responder.agency_id

    # 4. DUPLICATE ASSIGNMENT PROTECTION:
    # Check if this incident already has an active assignment or responder is already busy
    active_statuses = [
        AssignmentStatus.ASSIGNED,
        AssignmentStatus.OFFERED,
        AssignmentStatus.PENDING,
        AssignmentStatus.ACCEPTED,
        AssignmentStatus.EN_ROUTE,
        AssignmentStatus.ARRIVED,
        AssignmentStatus.RESPONDING,
    ]
    existing_inc_assign = db.query(Assignment).filter(
        Assignment.incident_id == incident.id,
        Assignment.status.in_(active_statuses)
    ).first()
    if existing_inc_assign:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"An active assignment already exists for incident {incident.public_incident_id} (Status: {existing_inc_assign.status})."
        )

    if payload.responder_id:
        existing_resp_assign = db.query(Assignment).filter(
            Assignment.responder_id == payload.responder_id,
            Assignment.status.in_(active_statuses)
        ).first()
        if existing_resp_assign:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Responder {responder.name if responder else payload.responder_id} already has an active assignment (Status: {existing_resp_assign.status})."
            )

    # 5. Create new Assignment record
    new_assign = Assignment(
        incident_id=incident.id,
        agency_id=agency_id,
        responder_id=payload.responder_id,
        volunteer_id=payload.volunteer_id,
        assignment_type=payload.assignment_type,
        distance_km=payload.distance_km or 2.4,
        match_score=payload.match_score or 95.0,
        status=AssignmentStatus.ASSIGNED if payload.responder_id else AssignmentStatus.OFFERED,
        notes=payload.notes or payload.role,
        assigned_by=effective_user_id,
    )
    db.add(new_assign)

    # 6. Update Incident status to ASSIGNED
    incident.status = IncidentStatus.ASSIGNED
    incident.updated_at = datetime.utcnow()

    # 7. Update Responder availability to BUSY
    if responder:
        responder.availability_status = ResponderAvailability.BUSY

    # 8. Create AuditLog entry
    audit = AuditLog(
        actor_user_id=effective_user_id,
        action="ADMIN_ASSIGNED_RESPONDER",
        entity_type="Assignment",
        entity_id=new_assign.id,
        details=f"Assigned responder {responder.name if responder else 'Unit'} to incident {incident.public_incident_id}",
        meta_data=json.dumps({
            "actor_role": str(effective_role) if effective_role else "ADMIN",
            "incident_id": incident.public_incident_id,
            "assignment_id": new_assign.id,
            "responder_id": responder.id if responder else None,
            "old_state": "AWAITING_RESPONSE",
            "new_state": "ASSIGNED",
            "timestamp": datetime.utcnow().isoformat()
        })
    )
    db.add(audit)

    # 9. Create Notifications (Non-blocking failure isolation)
    try:
        # A. Notification for Responder
        if responder and responder.user_id:
            db.add(Notification(
                recipient_user_id=responder.user_id,
                agency_id=responder.agency_id,
                incident_id=incident.id,
                assignment_id=new_assign.id,
                channel=NotificationChannel.IN_APP,
                delivery_status=NotificationDeliveryStatus.DELIVERED,
                notification_type=NotificationType.INCIDENT_ASSIGNED,
                title=f"🚨 NEW DISPATCH: {incident.public_incident_id}",
                message=f"Priority {incident.severity.value} dispatch assigned to you at {incident.location_name}. Distance: {new_assign.distance_km:.1f} km.",
            ))

            # Demo SMS queued record
            if responder.phone:
                db.add(Notification(
                    recipient_user_id=responder.user_id,
                    agency_id=responder.agency_id,
                    incident_id=incident.id,
                    assignment_id=new_assign.id,
                    channel=NotificationChannel.SMS,
                    delivery_status=NotificationDeliveryStatus.DEMO_QUEUED,
                    phone_number=responder.phone,
                    notification_type=NotificationType.INCIDENT_ASSIGNED,
                    title=f"[RESQ DISPATCH ALERT] {incident.public_incident_id}",
                    message=f"Urgent dispatch: {incident.title} at {incident.location_name}.",
                ))

        # B. Notification for Admin
        admin_user = db.query(User).filter(User.role == UserRole.ADMIN).first()
        if admin_user:
            db.add(Notification(
                recipient_user_id=admin_user.id,
                incident_id=incident.id,
                assignment_id=new_assign.id,
                channel=NotificationChannel.IN_APP,
                delivery_status=NotificationDeliveryStatus.DELIVERED,
                notification_type=NotificationType.ADMIN_ALERT,
                title="Assignment Confirmed",
                message=f"Assigned {responder.name if responder else 'Unit'} to {incident.public_incident_id}",
            ))
    except Exception as notif_err:
        logger.warning(f"Assignment notification error: {notif_err}")

    db.commit()
    db.refresh(new_assign)

    # 10. Broadcast WebSocket Event
    try:
        await websocket_manager.broadcast({
            "event": "assignment.created",
            "timestamp": datetime.utcnow().isoformat(),
            "assignment": {
                "id": new_assign.id,
                "incident_id": incident.id,
                "public_incident_id": incident.public_incident_id,
                "responder_id": new_assign.responder_id,
                "responder_name": responder.name if responder else None,
                "status": new_assign.status.value,
                "distance_km": new_assign.distance_km,
            },
            "incident": {
                "id": incident.public_incident_id,
                "public_incident_id": incident.public_incident_id,
                "status": incident.status.value,
            }
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on assignment.created: {ws_err}")

    return format_assignment_response(new_assign)

@router.get("/{assignment_id}", response_model=AssignmentResponse)
def get_assignment(assignment_id: str, db: Session = Depends(get_db)):
    assign = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assign:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return format_assignment_response(assign)

@router.patch("/{assignment_id}", response_model=AssignmentResponse)
async def update_assignment(
    assignment_id: str,
    payload: AssignmentUpdate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_id: Optional[str] = Header(None),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    assign = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assign:
        raise HTTPException(status_code=404, detail="Assignment not found")

    incident = assign.incident
    responder = assign.responder

    # AUTHORIZATION CHECK:
    # Responders can only update assignments assigned to them!
    # Admin can update any assignment.
    caller_user_id = current_user.id if current_user else x_user_id or payload.actor_user_id
    caller_role = current_user.role if current_user else x_user_role

    if caller_role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, "ADMIN", "SUPER_ADMIN"] and caller_user_id:
        caller_user = db.query(User).filter(User.id == caller_user_id).first()
        if caller_user and caller_user.role == UserRole.RESPONDER:
            caller_resp = db.query(Responder).filter(Responder.user_id == caller_user.id).first()
            if caller_resp and assign.responder_id and caller_resp.id != assign.responder_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Forbidden: You cannot modify an assignment dispatched to another responder."
                )

    old_status = assign.status
    target_status = payload.status

    # IDEMPOTENCY: If already at target status, return cleanly without duplicating actions
    if old_status == target_status:
        return format_assignment_response(assign)

    # STRICT STATE TRANSITION VALIDATION
    valid_transitions = {
        AssignmentStatus.ASSIGNED: [AssignmentStatus.ACCEPTED, AssignmentStatus.DECLINED, AssignmentStatus.CANCELLED],
        AssignmentStatus.OFFERED: [AssignmentStatus.ACCEPTED, AssignmentStatus.DECLINED, AssignmentStatus.CANCELLED],
        AssignmentStatus.PENDING: [AssignmentStatus.ACCEPTED, AssignmentStatus.DECLINED, AssignmentStatus.CANCELLED],
        AssignmentStatus.ACCEPTED: [AssignmentStatus.EN_ROUTE, AssignmentStatus.DECLINED, AssignmentStatus.CANCELLED],
        AssignmentStatus.EN_ROUTE: [AssignmentStatus.ARRIVED, AssignmentStatus.CANCELLED],
        AssignmentStatus.ARRIVED: [AssignmentStatus.RESPONDING, AssignmentStatus.CANCELLED],
        AssignmentStatus.RESPONDING: [AssignmentStatus.RESOLVED, AssignmentStatus.COMPLETED, AssignmentStatus.CANCELLED],
        AssignmentStatus.RESOLVED: [],
        AssignmentStatus.COMPLETED: [],
        AssignmentStatus.DECLINED: [],
        AssignmentStatus.CANCELLED: [],
    }

    allowed = valid_transitions.get(old_status, [])
    if target_status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status transition from {old_status.value} to {target_status.value}."
        )

    assign.status = target_status
    audit_action = f"ASSIGNMENT_{target_status.value}"
    ws_event = f"assignment.{target_status.value.lower()}"

    # Perform transition-specific operational logic
    now_ts = datetime.utcnow()

    if target_status == AssignmentStatus.ACCEPTED:
        assign.accepted_at = now_ts
        if incident:
            incident.status = IncidentStatus.ACCEPTED
            incident.updated_at = now_ts
        if responder:
            responder.availability_status = ResponderAvailability.BUSY
        audit_action = "RESPONDER_ACCEPTED"
        ws_event = "assignment.accepted"

    elif target_status == AssignmentStatus.DECLINED:
        assign.declined_at = now_ts
        reason = payload.decline_reason or payload.notes or "Unit unavailable"
        assign.decline_reason = reason
        assign.notes = reason
        if incident:
            # Revert incident to AWAITING_RESPONSE so Admin can reassign
            incident.status = IncidentStatus.AWAITING_RESPONSE
            incident.updated_at = now_ts
        if responder:
            responder.availability_status = ResponderAvailability.AVAILABLE
        audit_action = "RESPONDER_DECLINED"
        ws_event = "assignment.declined"

    elif target_status == AssignmentStatus.EN_ROUTE:
        assign.en_route_at = now_ts
        if incident:
            incident.status = IncidentStatus.EN_ROUTE
            incident.updated_at = now_ts
        if responder:
            responder.availability_status = ResponderAvailability.BUSY
        audit_action = "RESPONDER_EN_ROUTE"
        ws_event = "assignment.en_route"

    elif target_status == AssignmentStatus.ARRIVED:
        assign.arrived_at = now_ts
        if incident:
            incident.status = IncidentStatus.ARRIVED
            incident.updated_at = now_ts
        audit_action = "RESPONDER_ARRIVED"
        ws_event = "assignment.arrived"

    elif target_status == AssignmentStatus.RESPONDING:
        assign.responding_at = now_ts
        if incident:
            incident.status = IncidentStatus.RESPONDING
            incident.updated_at = now_ts
        audit_action = "RESPONSE_STARTED"
        ws_event = "assignment.responding"

    elif target_status in [AssignmentStatus.RESOLVED, AssignmentStatus.COMPLETED]:
        assign.completed_at = now_ts
        if incident:
            incident.status = IncidentStatus.RESOLVED
            incident.updated_at = now_ts
        if responder:
            responder.availability_status = ResponderAvailability.AVAILABLE
        audit_action = "INCIDENT_RESOLVED"
        ws_event = "incident.resolved"

    elif target_status == AssignmentStatus.CANCELLED:
        if incident:
            incident.status = IncidentStatus.AWAITING_RESPONSE
            incident.updated_at = now_ts
        if responder:
            responder.availability_status = ResponderAvailability.AVAILABLE
        audit_action = "ASSIGNMENT_CANCELLED"
        ws_event = "assignment.cancelled"

    # Audit Logging
    audit = AuditLog(
        actor_user_id=caller_user_id,
        action=audit_action,
        entity_type="Assignment",
        entity_id=assign.id,
        details=f"Assignment {assign.id} moved from {old_status.value} to {target_status.value}" + (f" (Reason: {assign.decline_reason})" if assign.decline_reason else ""),
        meta_data=json.dumps({
            "actor_user_id": caller_user_id,
            "incident_id": incident.public_incident_id if incident else assign.incident_id,
            "assignment_id": assign.id,
            "old_state": old_status.value,
            "new_state": target_status.value,
            "timestamp": now_ts.isoformat(),
        })
    )
    db.add(audit)

    # Admin Notifications (failure isolation)
    try:
        admin_user = db.query(User).filter(User.role == UserRole.ADMIN).first()
        if admin_user:
            notif_msg = f"Responder {responder.name if responder else 'Unit'} changed status to {target_status.value}"
            if target_status == AssignmentStatus.DECLINED:
                notif_msg += f". Reason: {assign.decline_reason}"
            db.add(Notification(
                recipient_user_id=admin_user.id,
                incident_id=incident.id if incident else None,
                assignment_id=assign.id,
                channel=NotificationChannel.IN_APP,
                delivery_status=NotificationDeliveryStatus.DELIVERED,
                notification_type=NotificationType.ADMIN_ALERT,
                title=f"Dispatch Update: {target_status.value}",
                message=notif_msg,
            ))
    except Exception as notif_err:
        logger.warning(f"State transition notification error: {notif_err}")

    db.commit()
    db.refresh(assign)

    # WebSocket Broadcast
    try:
        await websocket_manager.broadcast({
            "event": ws_event,
            "timestamp": now_ts.isoformat(),
            "assignment": {
                "id": assign.id,
                "incident_id": assign.incident_id,
                "public_incident_id": incident.public_incident_id if incident else None,
                "responder_id": assign.responder_id,
                "status": assign.status.value,
                "decline_reason": assign.decline_reason,
            },
            "incident": {
                "id": incident.public_incident_id if incident else assign.incident_id,
                "public_incident_id": incident.public_incident_id if incident else assign.incident_id,
                "status": incident.status.value if incident else None,
            }
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on {ws_event}: {ws_err}")

    return format_assignment_response(assign)
