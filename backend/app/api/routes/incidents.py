import os
import io
import random
import logging
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form, Query
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from typing import List, Optional
from PIL import Image
from app.core.database import get_db
from app.models.incident import Incident, IncidentMedia, IncidentStatus, IncidentType, IncidentSeverity, AIAnalysis
from app.models.user import User
from app.models.audit_log import AuditLog
from app.schemas.incident import (
    IncidentCreate,
    IncidentUpdate,
    IncidentResponse,
    IncidentMediaResponse,
)
from app.core.websocket import websocket_manager
from app.services.notification_service import process_incident_notifications
from app.services.ai.incident_analyzer import incident_analyzer

logger = logging.getLogger(__name__)

UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "uploads"))
os.makedirs(UPLOAD_DIR, exist_ok=True)

router = APIRouter(prefix="/incidents", tags=["Incidents"])

def format_incident_response(inc: Incident) -> IncidentResponse:
    reporter_name = "Anonymous Citizen"
    if inc.reporter:
        reporter_name = inc.reporter.name

    return IncidentResponse(
        id=inc.id,
        public_incident_id=inc.public_incident_id,
        client_incident_id=inc.client_incident_id,
        ai_analysis_status=inc.ai_analysis_status or "PENDING",
        ai_analysis_data=inc.ai_analysis_data,
        title=inc.title,
        incident_type=inc.incident_type,
        description=inc.description,
        severity=inc.severity,
        source=inc.source,
        location_name=inc.location_name,
        latitude=inc.latitude,
        longitude=inc.longitude,
        location_accuracy=inc.location_accuracy or 18.0,
        voice_transcript=inc.voice_transcript,
        status=inc.status,
        reported_by_user_id=inc.reported_by_user_id,
        reporter_name=reporter_name,
        distance_km=inc.distance_km or 2.4,
        capability_match_score=inc.capability_match_score or 95,
        reported_at=inc.reported_at,
        updated_at=inc.updated_at,
        media_items=[
            IncidentMediaResponse(
                id=m.id,
                media_type=m.media_type,
                object_key=m.object_key,
                original_filename=m.original_filename,
                mime_type=m.mime_type,
                file_size=m.file_size,
                created_at=m.created_at,
            )
            for m in (inc.media_items or [])
        ],
    )

@router.get("", response_model=List[IncidentResponse])
def list_incidents(db: Session = Depends(get_db)):
    incidents = db.query(Incident).order_by(Incident.reported_at.desc()).all()
    return [format_incident_response(i) for i in incidents]

@router.post("", response_model=IncidentResponse, status_code=201)
async def create_incident(payload: IncidentCreate, db: Session = Depends(get_db)):
    # 0. Idempotency Check (Duplicate protection for offline sync retries)
    if payload.client_incident_id:
        existing = db.query(Incident).filter(Incident.client_incident_id == payload.client_incident_id).first()
        if existing:
            logger.info(f"Duplicate submission detected with client_incident_id={payload.client_incident_id}. Returning existing incident {existing.public_incident_id}.")
            return format_incident_response(existing)

    # Generate guaranteed unique public ID
    while True:
        candidate_id = f"INC-2026-{random.randint(100000, 999999)}"
        if not db.query(Incident).filter(Incident.public_incident_id == candidate_id).first():
            public_id = candidate_id
            break

    # 1. Resolve authentic user identity if provided, otherwise Anonymous Citizen
    verified_user_id = None
    reporter_name = "Anonymous Citizen"
    if payload.reported_by_user_id:
        user = db.query(User).filter(User.id == payload.reported_by_user_id).first()
        if user:
            verified_user_id = user.id
            reporter_name = user.name

    new_incident = Incident(
        public_incident_id=public_id,
        client_incident_id=payload.client_incident_id,
        reported_by_user_id=verified_user_id,
        title=payload.title,
        incident_type=payload.incident_type,
        description=payload.description,
        severity=payload.severity,
        source=payload.source,
        location_name=payload.location_name,
        latitude=payload.latitude,
        longitude=payload.longitude,
        location_accuracy=payload.location_accuracy,
        voice_transcript=payload.voice_transcript,
        status=IncidentStatus.AWAITING_RESPONSE,
        ai_analysis_status="PENDING",
    )
    
    # 2. Database commit FIRST (source of truth)
    try:
        db.add(new_incident)
        db.commit()
        db.refresh(new_incident)
    except IntegrityError:
        db.rollback()
        if payload.client_incident_id:
            existing = db.query(Incident).filter(Incident.client_incident_id == payload.client_incident_id).first()
            if existing:
                logger.info(f"Concurrent duplicate detected for client_incident_id={payload.client_incident_id}. Returning existing {existing.public_incident_id}.")
                return format_incident_response(existing)
        raise HTTPException(status_code=409, detail="Concurrent incident creation conflict")

    audit = AuditLog(
        action="INCIDENT_CREATED",
        entity_type="Incident",
        entity_id=new_incident.id,
        details=f"Created incident {new_incident.public_incident_id}: {new_incident.title} (Reporter: {reporter_name})"
    )
    db.add(audit)
    db.commit()
    db.refresh(new_incident)

    # 3. Prepare response model before notifications (Guarantees caller response is never affected by notification failures)
    incident_response = format_incident_response(new_incident)

    # 4. Notification, SMS dispatch & WebSocket broadcast (Non-blocking failure isolation)
    try:
        notif_summary = await process_incident_notifications(db, new_incident)
        logger.info(f"Notification processing completed for {new_incident.public_incident_id}: {notif_summary}")
    except Exception as notif_err:
        logger.error(f"Notification processing error for {new_incident.public_incident_id}: {notif_err}", exc_info=True)

    return incident_response

@router.get("/{incident_id}", response_model=IncidentResponse)
def get_incident(incident_id: str, db: Session = Depends(get_db)):
    incident = db.query(Incident).filter(
        (Incident.id == incident_id) | (Incident.public_incident_id == incident_id)
    ).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    return format_incident_response(incident)

@router.patch("/{incident_id}", response_model=IncidentResponse)
async def update_incident(incident_id: str, payload: IncidentUpdate, db: Session = Depends(get_db)):
    incident = db.query(Incident).filter(
        (Incident.id == incident_id) | (Incident.public_incident_id == incident_id)
    ).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    prev_status = incident.status.value

    if payload.status:
        incident.status = payload.status
    if payload.severity:
        incident.severity = payload.severity
    if payload.description:
        incident.description = payload.description

    # Database commit FIRST
    audit = AuditLog(
        action="INCIDENT_UPDATED",
        entity_type="Incident",
        entity_id=incident.id,
        details=f"Updated status of {incident.public_incident_id} from {prev_status} to {incident.status.value}"
    )
    db.add(audit)
    db.commit()
    db.refresh(incident)

    # Broadcast real-time status change AFTER commit
    if payload.status and payload.status.value != prev_status:
        try:
            await websocket_manager.broadcast({
                "event": "incident.status_changed",
                "timestamp": incident.updated_at.isoformat(),
                "incident": {
                    "id": incident.public_incident_id,
                    "public_incident_id": incident.public_incident_id,
                    "status": incident.status.value,
                    "previous_status": prev_status,
                }
            })
        except Exception as ws_err:
            logger.warning(f"WebSocket broadcast error for incident.status_changed: {ws_err}")

    return format_incident_response(incident)

@router.post("/{incident_id}/media", response_model=IncidentMediaResponse, status_code=201)
async def upload_incident_media(
    incident_id: str,
    file: Optional[UploadFile] = File(None),
    original_filename: Optional[str] = Query(None),
    mime_type: Optional[str] = Query(None),
    file_size: Optional[int] = Query(None),
    media_type: Optional[str] = Query("image"),
    db: Session = Depends(get_db)
):
    incident = db.query(Incident).filter(
        (Incident.id == incident_id) | (Incident.public_incident_id == incident_id)
    ).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    if file:
        filename = file.filename or "evidence.jpg"
        file_bytes = await file.read()
        f_size = len(file_bytes)
        m_type = file.content_type or "application/octet-stream"
        det_type = "image" if m_type.startswith("image/") else "video" if m_type.startswith("video/") else "image"

        # Check if identical media already attached to prevent duplicate uploads
        existing_media = db.query(IncidentMedia).filter(
            IncidentMedia.incident_id == incident.id,
            IncidentMedia.original_filename == filename
        ).first()
        if existing_media:
            return existing_media

        clean_name = f"{incident.public_incident_id}_{filename}"
        disk_path = os.path.join(UPLOAD_DIR, clean_name)
        with open(disk_path, "wb") as f:
            f.write(file_bytes)

        object_key = f"/uploads/{clean_name}"

        media = IncidentMedia(
            incident_id=incident.id,
            media_type=det_type,
            object_key=object_key,
            original_filename=filename,
            mime_type=m_type,
            file_size=f_size,
        )
        db.add(media)
        db.commit()
        db.refresh(media)

        # Trigger Gemini multimodal analysis on actual media
        pil_image = None
        if det_type == "image":
            try:
                pil_image = Image.open(io.BytesIO(file_bytes))
            except Exception as img_err:
                logger.warning(f"Failed to open image for Gemini analysis: {img_err}")

        if pil_image:
            try:
                analysis = await incident_analyzer.analyze_incident(
                    text=incident.description,
                    transcript=incident.voice_transcript,
                    image=pil_image
                )

                # Persist AIAnalysis record linked to this incident
                ai_rec = AIAnalysis(
                    incident_id=incident.id,
                    model_name="Gemini-Multimodal-Triage",
                    model_version="2.0",
                    incident_type=analysis.incident_type.value if hasattr(analysis.incident_type, "value") else str(analysis.incident_type),
                    severity=analysis.severity.value if hasattr(analysis.severity, "value") else str(analysis.severity),
                    confidence=analysis.severity_confidence,
                    people_affected=analysis.people_affected,
                    raw_output_reference=analysis.summary,
                )
                db.add(ai_rec)

                incident.ai_analysis_status = "COMPLETED"
                incident.ai_analysis_data = analysis.model_dump_json()

                ai_type_str = str(analysis.incident_type.value if hasattr(analysis.incident_type, "value") else analysis.incident_type).upper()
                if hasattr(IncidentType, ai_type_str):
                    incident.incident_type = getattr(IncidentType, ai_type_str)

                ai_sev_str = str(analysis.severity.value if hasattr(analysis.severity, "value") else analysis.severity).upper()
                if hasattr(IncidentSeverity, ai_sev_str):
                    incident.severity = getattr(IncidentSeverity, ai_sev_str)

                # If title was generic or mismatched (e.g. Building Fire when evidence shows Road Accident), update title
                if "Emergency Incident" in incident.title or "Building Fire" in incident.title or "Distress" in incident.title or "Visual Evidence" in incident.title:
                    clean_type_title = ai_type_str.replace("_", " ").title()
                    incident.title = f"{clean_type_title} Emergency"

                db.commit()
                db.refresh(incident)

                # Broadcast enriched incident update including media_items
                try:
                    await websocket_manager.broadcast({
                        "event": "incident.updated",
                        "timestamp": datetime.utcnow().isoformat(),
                        "incident": {
                            "id": incident.public_incident_id,
                            "public_incident_id": incident.public_incident_id,
                            "title": incident.title,
                            "type": incident.incident_type.value,
                            "severity": incident.severity.value,
                            "status": incident.status.value,
                            "ai_analysis_status": incident.ai_analysis_status,
                            "ai_analysis_data": incident.ai_analysis_data,
                            "media_items": [
                                {
                                    "id": m.id,
                                    "media_type": m.media_type,
                                    "object_key": m.object_key,
                                    "original_filename": m.original_filename,
                                    "mime_type": m.mime_type,
                                    "file_size": m.file_size,
                                    "created_at": m.created_at.isoformat() if hasattr(m.created_at, "isoformat") else str(m.created_at),
                                }
                                for m in (incident.media_items or [])
                            ],
                        }
                    })
                except Exception as ws_err:
                    logger.warning(f"WebSocket broadcast error on media analysis: {ws_err}")

            except Exception as ai_err:
                logger.error(f"Error during media AI analysis: {ai_err}", exc_info=True)
                incident.ai_analysis_status = "FAILED"
                db.commit()

        return media
    else:
        # Fallback for metadata-only submission
        media = IncidentMedia(
            incident_id=incident.id,
            media_type=media_type or "image",
            object_key=f"/uploads/{original_filename or 'evidence.jpg'}",
            original_filename=original_filename or "evidence.jpg",
            mime_type=mime_type or "image/jpeg",
            file_size=file_size or 0,
        )
        db.add(media)
        db.commit()
        db.refresh(media)
        return media
