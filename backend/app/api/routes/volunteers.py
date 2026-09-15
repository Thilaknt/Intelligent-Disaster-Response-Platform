from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.models.volunteer import Volunteer, VolunteerSkill
from app.models.audit_log import AuditLog
from app.schemas.volunteer import VolunteerCreate, VolunteerUpdate, VolunteerResponse

router = APIRouter(prefix="/volunteers", tags=["Volunteers"])

@router.get("", response_model=List[VolunteerResponse])
def list_volunteers(db: Session = Depends(get_db)):
    return db.query(Volunteer).all()

@router.post("", response_model=VolunteerResponse, status_code=201)
def create_volunteer(payload: VolunteerCreate, db: Session = Depends(get_db)):
    existing = db.query(Volunteer).filter(Volunteer.volunteer_code == payload.volunteer_code).first()
    if existing:
        raise HTTPException(status_code=400, detail="Volunteer code already exists")

    new_vol = Volunteer(
        volunteer_code=payload.volunteer_code,
        name=payload.name,
        phone=payload.phone,
        email=payload.email,
        operating_area=payload.operating_area,
        operating_radius_km=payload.operating_radius_km,
        latitude=payload.latitude,
        longitude=payload.longitude,
    )
    db.add(new_vol)
    db.commit()
    db.refresh(new_vol)

    for skill_name in payload.skills:
        vskill = VolunteerSkill(volunteer_id=new_vol.id, skill=skill_name)
        db.add(vskill)

    audit = AuditLog(
        action="VOLUNTEER_REGISTERED",
        entity_type="Volunteer",
        entity_id=new_vol.id,
        details=f"Registered volunteer {new_vol.name} ({new_vol.volunteer_code})"
    )
    db.add(audit)
    db.commit()
    db.refresh(new_vol)

    return new_vol

@router.get("/{volunteer_id}", response_model=VolunteerResponse)
def get_volunteer(volunteer_id: str, db: Session = Depends(get_db)):
    volunteer = db.query(Volunteer).filter(
        (Volunteer.id == volunteer_id) | (Volunteer.volunteer_code == volunteer_id)
    ).first()
    if not volunteer:
        raise HTTPException(status_code=404, detail="Volunteer not found")
    return volunteer

@router.patch("/{volunteer_id}", response_model=VolunteerResponse)
def update_volunteer(volunteer_id: str, payload: VolunteerUpdate, db: Session = Depends(get_db)):
    volunteer = db.query(Volunteer).filter(
        (Volunteer.id == volunteer_id) | (Volunteer.volunteer_code == volunteer_id)
    ).first()
    if not volunteer:
        raise HTTPException(status_code=404, detail="Volunteer not found")

    if payload.availability_status:
        volunteer.availability_status = payload.availability_status
    if payload.operating_radius_km:
        volunteer.operating_radius_km = payload.operating_radius_km
    if payload.operating_area:
        volunteer.operating_area = payload.operating_area

    audit = AuditLog(
        action="VOLUNTEER_UPDATED",
        entity_type="Volunteer",
        entity_id=volunteer.id,
        details=f"Updated volunteer {volunteer.volunteer_code} availability to {volunteer.availability_status}"
    )
    db.add(audit)
    db.commit()
    db.refresh(volunteer)

    return volunteer
