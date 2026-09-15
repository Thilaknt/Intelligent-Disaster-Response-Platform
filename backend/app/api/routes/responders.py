import logging
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.core.security import hash_password, get_current_user
from app.core.spatial import coords_to_point
from app.models.user import User, UserRole
from app.models.agency import Agency
from app.models.responder import Responder, ResponderStatus, ResponderAvailability, ResponderVerification
from app.models.responder_capability import ResponderCapability, CapabilityType
from app.models.responder_location import ResponderLocation, LocationSource
from app.models.audit_log import AuditLog
from app.schemas.responder import (
    ResponderCreate,
    ResponderUpdate,
    ResponderResponse,
    LocationUpdateRequest,
    ResponderLocationResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/responders", tags=["Responders"])

def format_responder_response(resp: Responder) -> ResponderResponse:
    caps = [c.capability for c in (resp.capabilities or [])]
    return ResponderResponse(
        id=resp.id,
        user_id=resp.user_id,
        agency_id=resp.agency_id,
        agency_name=resp.agency.name if resp.agency else None,
        name=resp.name,
        role=resp.role,
        designation=resp.designation or resp.role,
        skills=resp.skills,
        phone=resp.phone,
        email=resp.user.email if resp.user else None,
        status=resp.status,
        availability_status=resp.availability_status,
        verification_status=resp.verification_status,
        operating_radius_km=resp.operating_radius_km,
        latitude=resp.latitude,
        longitude=resp.longitude,
        capabilities=caps,
        last_location_update=resp.last_location_update,
        created_at=resp.created_at,
    )

@router.get("/me", response_model=ResponderResponse)
def get_my_responder_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Retrieve authenticated responder profile (Requirement 5 & 8).
    """
    resp = db.query(Responder).filter(Responder.user_id == current_user.id).first()
    if not resp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No responder profile associated with this user account",
        )
    return format_responder_response(resp)

@router.get("", response_model=List[ResponderResponse])
def list_responders(agency_id: Optional[str] = Query(None), db: Session = Depends(get_db)):
    query = db.query(Responder)
    if agency_id:
        query = query.filter(Responder.agency_id == agency_id)
    responders = query.order_by(Responder.created_at.desc()).all()
    return [format_responder_response(r) for r in responders]

@router.post("", response_model=ResponderResponse, status_code=status.HTTP_201_CREATED)
def create_responder(payload: ResponderCreate, db: Session = Depends(get_db)):
    agency = db.query(Agency).filter(Agency.id == payload.agency_id).first()
    if not agency:
        raise HTTPException(status_code=404, detail="Agency not found")

    # Provision linked User account for persistent login if email is supplied
    user_id = None
    if payload.email:
        existing_user = db.query(User).filter(User.email == payload.email).first()
        if existing_user:
            user_id = existing_user.id
        else:
            pwd_hash = hash_password(payload.password or "Responder@123")
            new_user = User(
                name=payload.name,
                email=payload.email,
                phone=payload.phone,
                password_hash=pwd_hash,
                role=UserRole.RESPONDER,
                is_active=True
            )
            db.add(new_user)
            db.commit()
            db.refresh(new_user)
            user_id = new_user.id

    new_resp = Responder(
        agency_id=payload.agency_id,
        user_id=user_id,
        name=payload.name,
        role=payload.role,
        designation=payload.designation or payload.role,
        skills=payload.skills or ", ".join([c.value for c in payload.capabilities]),
        phone=payload.phone,
        operating_radius_km=payload.operating_radius_km,
        latitude=payload.latitude,
        longitude=payload.longitude,
        status=ResponderStatus.AVAILABLE,
        availability_status=ResponderAvailability.AVAILABLE,
        verification_status=ResponderVerification.VERIFIED,
    )
    db.add(new_resp)
    db.commit()
    db.refresh(new_resp)

    # Add normalized capabilities
    for cap in payload.capabilities:
        rc = ResponderCapability(responder_id=new_resp.id, capability=cap)
        db.add(rc)

    # Add initial location record
    loc_point = coords_to_point(payload.latitude, payload.longitude)
    init_loc = ResponderLocation(
        responder_id=new_resp.id,
        location=loc_point,
        latitude=payload.latitude,
        longitude=payload.longitude,
        accuracy_meters=10.0,
        source=payload.source,
    )
    db.add(init_loc)

    audit = AuditLog(
        action="RESPONDER_REGISTERED",
        entity_type="Responder",
        entity_id=new_resp.id,
        details=f"Registered persistent responder {new_resp.name} ({new_resp.role}) under agency {agency.name}",
        meta_data=f'{{"agency_id": "{agency.id}", "user_id": "{user_id}"}}'
    )
    db.add(audit)
    db.commit()
    db.refresh(new_resp)

    return format_responder_response(new_resp)

@router.get("/{responder_id}", response_model=ResponderResponse)
def get_responder(responder_id: str, db: Session = Depends(get_db)):
    resp = db.query(Responder).filter(Responder.id == responder_id).first()
    if not resp:
        raise HTTPException(status_code=404, detail="Responder not found")
    return format_responder_response(resp)

@router.patch("/{responder_id}", response_model=ResponderResponse)
def update_responder(responder_id: str, payload: ResponderUpdate, db: Session = Depends(get_db)):
    resp = db.query(Responder).filter(Responder.id == responder_id).first()
    if not resp:
        raise HTTPException(status_code=404, detail="Responder not found")

    if payload.designation:
        resp.designation = payload.designation
    if payload.status:
        resp.status = payload.status
    if payload.availability_status:
        resp.availability_status = payload.availability_status
    if payload.verification_status:
        resp.verification_status = payload.verification_status
    if payload.operating_radius_km is not None:
        resp.operating_radius_km = payload.operating_radius_km

    if payload.latitude is not None and payload.longitude is not None:
        resp.latitude = payload.latitude
        resp.longitude = payload.longitude
        resp.last_location_update = datetime.utcnow()
        
        # Append to location history
        new_loc = ResponderLocation(
            responder_id=resp.id,
            location=coords_to_point(payload.latitude, payload.longitude),
            latitude=payload.latitude,
            longitude=payload.longitude,
            accuracy_meters=10.0,
            source=LocationSource.DEMO_SIMULATION,
        )
        db.add(new_loc)

    db.commit()
    db.refresh(resp)
    return format_responder_response(resp)

@router.post("/{responder_id}/location", response_model=ResponderLocationResponse, status_code=status.HTTP_201_CREATED)
def update_responder_location(responder_id: str, payload: LocationUpdateRequest, db: Session = Depends(get_db)):
    """
    Record real-time or synthetic/demo simulated responder coordinates.
    Clearly distinguishes GPS from DEMO_SIMULATION or MANUAL coordinates.
    """
    resp = db.query(Responder).filter(Responder.id == responder_id).first()
    if not resp:
        raise HTTPException(status_code=404, detail="Responder not found")

    resp.latitude = payload.latitude
    resp.longitude = payload.longitude
    resp.last_location_update = datetime.utcnow()

    loc_record = ResponderLocation(
        responder_id=resp.id,
        location=coords_to_point(payload.latitude, payload.longitude),
        latitude=payload.latitude,
        longitude=payload.longitude,
        accuracy_meters=payload.accuracy_meters,
        source=payload.source,
        timestamp=datetime.utcnow(),
    )
    db.add(loc_record)
    db.commit()
    db.refresh(loc_record)
    return loc_record

@router.get("/{responder_id}/locations", response_model=List[ResponderLocationResponse])
def get_responder_location_history(responder_id: str, limit: int = 50, db: Session = Depends(get_db)):
    """
    Retrieve location history breadcrumbs for a responder.
    """
    records = db.query(ResponderLocation).filter(
        ResponderLocation.responder_id == responder_id
    ).order_by(ResponderLocation.timestamp.desc()).limit(limit).all()
    return records
