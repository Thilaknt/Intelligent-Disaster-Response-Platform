import json
import logging
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.websocket import websocket_manager
from app.models.damage import DamageAssessment, DamageLevel, AssessmentStatus
from app.models.incident import Incident
from app.models.user import User, UserRole
from app.models.audit_log import AuditLog
from app.schemas.damage import (
    DamageAssessmentCreate,
    DamageAssessmentUpdate,
    DamageAssessmentResponse,
)
from app.services.damage_ai_service import analyze_damage_evidence
from app.api.routes.assignments import get_optional_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="", tags=["Damage & Impact Assessment"])

def _enforce_admin_authorization(current_user: Optional[User], x_user_role: Optional[str]):
    role = current_user.role if current_user else x_user_role
    if role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, "ADMIN", "SUPER_ADMIN", UserRole.AGENCY_ADMIN, "AGENCY_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Only administrative authorities or agency dispatchers can create or verify damage assessments."
        )

def _format_damage_response(d: DamageAssessment) -> DamageAssessmentResponse:
    inc_title = d.incident.title if d.incident else None
    return DamageAssessmentResponse(
        id=d.id,
        incident_id=d.incident_id,
        assessed_by=d.assessed_by,
        assessment_status=d.assessment_status,
        estimated_damage_level=d.estimated_damage_level,
        people_affected=d.people_affected,
        people_evacuated=d.people_evacuated,
        people_injured=d.people_injured,
        fatalities=d.fatalities,
        buildings_damaged=d.buildings_damaged,
        roads_damaged=d.roads_damaged,
        vehicles_damaged=d.vehicles_damaged,
        infrastructure_damaged=d.infrastructure_damaged,
        ai_classification=d.ai_classification,
        ai_summary=d.ai_summary,
        ai_confidence=d.ai_confidence,
        is_ai_assisted=d.is_ai_assisted,
        is_human_verified=d.is_human_verified,
        verified_by=d.verified_by,
        verified_at=d.verified_at,
        summary=d.summary,
        created_at=d.created_at,
        updated_at=d.updated_at,
        incident_title=inc_title,
    )

@router.get("/incidents/{incident_id}/damage", response_model=DamageAssessmentResponse)
def get_incident_damage_assessment(incident_id: str, db: Session = Depends(get_db)):
    # Lookup by public ID or UUID
    inc = db.query(Incident).filter((Incident.id == incident_id) | (Incident.public_incident_id == incident_id)).first()
    if not inc:
        raise HTTPException(status_code=404, detail=f"Incident '{incident_id}' not found")
    
    assessment = db.query(DamageAssessment).filter(DamageAssessment.incident_id == inc.id).first()
    if not assessment:
        raise HTTPException(status_code=404, detail=f"Damage assessment for incident '{incident_id}' not found")
    return _format_damage_response(assessment)

@router.post("/incidents/{incident_id}/damage", response_model=DamageAssessmentResponse, status_code=status.HTTP_201_CREATED)
async def create_incident_damage_assessment(
    incident_id: str,
    payload: DamageAssessmentCreate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    inc = db.query(Incident).filter((Incident.id == incident_id) | (Incident.public_incident_id == incident_id)).first()
    if not inc:
        raise HTTPException(status_code=404, detail=f"Incident '{incident_id}' not found")

    existing = db.query(DamageAssessment).filter(DamageAssessment.incident_id == inc.id).first()
    if existing:
        raise HTTPException(status_code=409, detail=f"Damage assessment already exists for incident '{inc.public_incident_id or inc.id}'")

    # Run AI damage analysis on evidence
    media_paths = [getattr(m, "object_key", getattr(m, "original_filename", "")) for m in (inc.media_items or [])]
    ai_res = analyze_damage_evidence(
        incident_type=inc.incident_type.value if hasattr(inc.incident_type, "value") else str(inc.incident_type),
        incident_title=inc.title,
        media_filepaths=media_paths,
        description=inc.description
    )

    assessment = DamageAssessment(
        incident_id=inc.id,
        assessed_by=actor_id,
        assessment_status=payload.assessment_status or AssessmentStatus.DRAFT,
        estimated_damage_level=payload.estimated_damage_level,
        people_affected=max(0, payload.people_affected),
        people_evacuated=max(0, payload.people_evacuated),
        people_injured=max(0, payload.people_injured),
        fatalities=max(0, payload.fatalities),
        buildings_damaged=max(0, payload.buildings_damaged),
        roads_damaged=max(0, payload.roads_damaged),
        vehicles_damaged=max(0, payload.vehicles_damaged),
        infrastructure_damaged=max(0, payload.infrastructure_damaged),
        ai_classification=ai_res.get("ai_classification"),
        ai_summary=ai_res.get("ai_summary"),
        ai_confidence=ai_res.get("ai_confidence"),
        is_ai_assisted=True,
        is_human_verified=False,
        summary=payload.summary or f"Damage assessment for {inc.title}",
    )
    db.add(assessment)

    audit = AuditLog(
        actor_user_id=actor_id,
        action="DAMAGE_ASSESSMENT_CREATED",
        entity_type="DamageAssessment",
        entity_id=assessment.id,
        details=f"Created damage assessment for incident '{inc.public_incident_id or inc.id}' (Damage Level: {assessment.estimated_damage_level.value})",
        meta_data=json.dumps({"incident_id": inc.id, "damage_level": assessment.estimated_damage_level.value})
    )
    db.add(audit)

    db.commit()
    db.refresh(assessment)

    # WebSocket Broadcast
    try:
        await websocket_manager.broadcast({
            "event": "damage_assessment.created",
            "timestamp": datetime.utcnow().isoformat(),
            "assessment": _format_damage_response(assessment).dict(default=str)
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on damage_assessment.created: {ws_err}")

    return _format_damage_response(assessment)

@router.patch("/damage-assessments/{assessment_id}", response_model=DamageAssessmentResponse)
async def update_damage_assessment(
    assessment_id: str,
    payload: DamageAssessmentUpdate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    assessment = db.query(DamageAssessment).filter(DamageAssessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=404, detail=f"Damage assessment '{assessment_id}' not found")

    update_data = payload.dict(exclude_unset=True)
    for k, v in update_data.items():
        if isinstance(v, int) and v < 0:
            raise HTTPException(status_code=400, detail=f"Field '{k}' cannot be negative")
        setattr(assessment, k, v)
    
    assessment.updated_at = datetime.utcnow()

    audit = AuditLog(
        actor_user_id=actor_id,
        action="DAMAGE_ASSESSMENT_UPDATED",
        entity_type="DamageAssessment",
        entity_id=assessment.id,
        details=f"Updated damage assessment for incident '{assessment.incident_id}'",
        meta_data=json.dumps(update_data, default=str)
    )
    db.add(audit)

    db.commit()
    db.refresh(assessment)

    try:
        await websocket_manager.broadcast({
            "event": "damage_assessment.updated",
            "timestamp": datetime.utcnow().isoformat(),
            "assessment": _format_damage_response(assessment).dict(default=str)
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on damage_assessment.updated: {ws_err}")

    return _format_damage_response(assessment)

@router.post("/damage-assessments/{assessment_id}/verify", response_model=DamageAssessmentResponse)
async def verify_damage_assessment(
    assessment_id: str,
    payload: Optional[dict] = None,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """
    Human operator verification transition:
    Sets assessment_status=VERIFIED, is_human_verified=True, verified_by, verified_at.
    """
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None
    verifier_name = (payload and payload.get("verifier_name")) or actor_id or "Chief Disaster Controller"

    assessment = db.query(DamageAssessment).filter(DamageAssessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=404, detail=f"Damage assessment '{assessment_id}' not found")

    now_ts = datetime.utcnow()
    assessment.assessment_status = AssessmentStatus.VERIFIED
    assessment.is_human_verified = True
    assessment.verified_by = verifier_name
    assessment.verified_at = now_ts
    assessment.updated_at = now_ts

    audit = AuditLog(
        actor_user_id=actor_id,
        action="DAMAGE_ASSESSMENT_VERIFIED",
        entity_type="DamageAssessment",
        entity_id=assessment.id,
        details=f"Human Administrator verified damage assessment '{assessment.id}'",
        meta_data=json.dumps({"verified_at": now_ts.isoformat(), "verified_by": actor_id})
    )
    db.add(audit)

    db.commit()
    db.refresh(assessment)

    try:
        await websocket_manager.broadcast({
            "event": "damage_assessment.verified",
            "timestamp": now_ts.isoformat(),
            "assessment": _format_damage_response(assessment).dict(default=str)
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on damage_assessment.verified: {ws_err}")

    return _format_damage_response(assessment)

@router.post("/incidents/{incident_id}/analyze-damage-evidence")
def analyze_incident_damage_evidence(incident_id: str, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter((Incident.id == incident_id) | (Incident.public_incident_id == incident_id)).first()
    if not inc:
        raise HTTPException(status_code=404, detail=f"Incident '{incident_id}' not found")
    
    media_paths = [getattr(m, "object_key", getattr(m, "original_filename", "")) for m in (inc.media_items or [])]
    return analyze_damage_evidence(
        incident_type=inc.incident_type.value if hasattr(inc.incident_type, "value") else str(inc.incident_type),
        incident_title=inc.title,
        media_filepaths=media_paths,
        description=inc.description
    )
