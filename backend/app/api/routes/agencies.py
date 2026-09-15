import math
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.core.spatial import coords_to_point
from app.core.security import hash_password, get_current_user, verify_agency_access
from app.models.user import User, UserRole
from app.models.agency import Agency, AgencyCapability, OperationalStatus, AgencyStatus, VerificationStatus
from app.models.responder import Responder, ResponderStatus, ResponderAvailability, ResponderVerification
from app.models.responder_capability import ResponderCapability, CapabilityType
from app.models.responder_location import ResponderLocation, LocationSource
from app.models.assignment import Assignment, AssignmentStatus
from app.models.audit_log import AuditLog
from app.schemas.agency import (
    AgencyCreate,
    AgencyUpdate,
    AgencyResponse,
    AgencyDetailResponse,
    AgencyOperationalActivity,
    CapabilityResponse,
)
from app.schemas.responder import ResponderCreate, ResponderResponse
from app.api.routes.responders import format_responder_response

router = APIRouter(prefix="/agencies", tags=["Agencies"])

def calculate_haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0  # Earth radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

def format_agency_response(agency: Agency, db: Session) -> AgencyResponse:
    resp_count = db.query(Responder).filter(Responder.agency_id == agency.id).count()
    return AgencyResponse(
        id=agency.id,
        name=agency.name,
        agency_type=agency.agency_type,
        registration_id=agency.registration_id,
        description=agency.description,
        operating_region=agency.operating_region,
        contact_phone=agency.contact_phone,
        contact_email=agency.contact_email,
        latitude=agency.latitude,
        longitude=agency.longitude,
        status=agency.status,
        verification_status=agency.verification_status,
        operational_status=agency.operational_status,
        is_demo=agency.is_demo,
        capabilities=[CapabilityResponse.model_validate(c) for c in (agency.capabilities or [])],
        responder_count=resp_count,
        created_at=agency.created_at,
    )

def format_agency_detail_response(agency: Agency, db: Session) -> AgencyDetailResponse:
    base = format_agency_response(agency, db)
    responders = db.query(Responder).filter(Responder.agency_id == agency.id).all()
    formatted_responders = [format_responder_response(r) for r in responders]
    
    assigned_count = db.query(Assignment).filter(Assignment.agency_id == agency.id).count()
    active_count = db.query(Assignment).filter(
        Assignment.agency_id == agency.id,
        Assignment.status.in_([AssignmentStatus.OFFERED, AssignmentStatus.ACCEPTED])
    ).count()
    completed_count = db.query(Assignment).filter(
        Assignment.agency_id == agency.id,
        Assignment.status == AssignmentStatus.COMPLETED
    ).count()
    
    return AgencyDetailResponse(
        **base.model_dump(),
        responders=formatted_responders,
        operational_activity=AgencyOperationalActivity(
            assigned_incidents=assigned_count,
            active_assignments=active_count,
            completed_assignments=completed_count,
        )
    )

@router.get("/nearby", response_model=List[AgencyResponse])
def get_nearby_agencies(
    latitude: float = Query(..., description="Latitude coordinate"),
    longitude: float = Query(..., description="Longitude coordinate"),
    radius_km: float = Query(10.0, description="Spatial search radius in km"),
    db: Session = Depends(get_db)
):
    agencies = db.query(Agency).all()
    nearby = []
    for agency in agencies:
        dist = calculate_haversine_distance(latitude, longitude, agency.latitude, agency.longitude)
        if dist <= radius_km:
            nearby.append(format_agency_response(agency, db))
    return nearby

@router.get("", response_model=List[AgencyResponse])
def list_agencies(db: Session = Depends(get_db)):
    agencies = db.query(Agency).order_by(Agency.created_at.desc()).all()
    return [format_agency_response(a, db) for a in agencies]

@router.post("", response_model=AgencyResponse, status_code=status.HTTP_201_CREATED)
def create_agency(payload: AgencyCreate, db: Session = Depends(get_db)):
    """
    Register a new emergency service organization in the database (Requirement 10).
    """
    existing = db.query(Agency).filter(Agency.registration_id == payload.registration_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Agency with this registration ID already exists")

    new_agency = Agency(
        name=payload.name,
        agency_type=payload.agency_type,
        registration_id=payload.registration_id,
        description=payload.description,
        operating_region=payload.operating_region,
        contact_phone=payload.contact_phone,
        contact_email=payload.contact_email,
        latitude=payload.latitude,
        longitude=payload.longitude,
        status=payload.status,
        is_demo=payload.is_demo,
    )
    db.add(new_agency)
    db.commit()
    db.refresh(new_agency)

    for cap_name in payload.capabilities:
        cap = AgencyCapability(agency_id=new_agency.id, capability=cap_name)
        db.add(cap)

    audit = AuditLog(
        action="AGENCY_CREATED",
        entity_type="Agency",
        entity_id=new_agency.id,
        details=f"Created emergency service organization {new_agency.name} ({new_agency.registration_id})"
    )
    db.add(audit)
    db.commit()
    db.refresh(new_agency)

    return format_agency_response(new_agency, db)

@router.get("/{agency_id}", response_model=AgencyDetailResponse)
def get_agency(agency_id: str, db: Session = Depends(get_db)):
    """
    Retrieve full service details including capabilities, responders, and operational activity (Requirement 7).
    """
    agency = db.query(Agency).filter(Agency.id == agency_id).first()
    if not agency:
        raise HTTPException(status_code=404, detail="Agency not found")
    return format_agency_detail_response(agency, db)

@router.patch("/{agency_id}", response_model=AgencyResponse)
def update_agency(agency_id: str, payload: AgencyUpdate, db: Session = Depends(get_db)):
    agency = db.query(Agency).filter(Agency.id == agency_id).first()
    if not agency:
        raise HTTPException(status_code=404, detail="Agency not found")

    if payload.name:
        agency.name = payload.name
    if payload.description is not None:
        agency.description = payload.description
    if payload.contact_phone:
        agency.contact_phone = payload.contact_phone
    if payload.contact_email is not None:
        agency.contact_email = payload.contact_email
    if payload.status:
        agency.status = payload.status
    if payload.operational_status:
        agency.operational_status = payload.operational_status
    if payload.verification_status:
        agency.verification_status = payload.verification_status

    audit = AuditLog(
        action="AGENCY_UPDATED",
        entity_type="Agency",
        entity_id=agency.id,
        details=f"Updated agency {agency.name} status={agency.status}, operational_status={agency.operational_status}"
    )
    db.add(audit)
    db.commit()
    db.refresh(agency)

    return format_agency_response(agency, db)

@router.post("/{agency_id}/responders", response_model=ResponderResponse, status_code=status.HTTP_201_CREATED)
def add_responder_to_agency(agency_id: str, payload: ResponderCreate, db: Session = Depends(get_db)):
    """
    Admin or Service Manager adds a persistent responder under this agency (Requirement 7 & 10).
    """
    agency = db.query(Agency).filter(Agency.id == agency_id).first()
    if not agency:
        raise HTTPException(status_code=404, detail="Agency not found")

    user_id = None
    if payload.email:
        existing_user = db.query(User).filter(User.email == payload.email).first()
        if existing_user:
            user_id = existing_user.id
            existing_user.agency_id = agency_id
        else:
            pwd_hash = hash_password(payload.password or "Responder@123")
            new_user = User(
                name=payload.name,
                email=payload.email,
                phone=payload.phone,
                password_hash=pwd_hash,
                role=UserRole.RESPONDER,
                agency_id=agency_id,
                is_active=True
            )
            db.add(new_user)
            db.commit()
            db.refresh(new_user)
            user_id = new_user.id

    new_resp = Responder(
        agency_id=agency_id,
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

    for cap in payload.capabilities:
        rc = ResponderCapability(responder_id=new_resp.id, capability=cap)
        db.add(rc)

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
        action="RESPONDER_ADDED_TO_AGENCY",
        entity_type="Responder",
        entity_id=new_resp.id,
        details=f"Added responder {new_resp.name} to agency {agency.name}",
    )
    db.add(audit)
    db.commit()
    db.refresh(new_resp)

    return format_responder_response(new_resp)
