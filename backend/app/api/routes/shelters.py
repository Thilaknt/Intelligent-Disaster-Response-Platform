import json
import logging
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.shelter import EvacuationShelter, PrePositionedResource, ShelterStatus, PrePositionedResourceStatus
from app.models.user import User, UserRole
from app.models.audit_log import AuditLog
from app.schemas.shelter import (
    EvacuationShelterCreate,
    EvacuationShelterUpdate,
    EvacuationShelterResponse,
    PrePositionedResourceCreate,
    PrePositionedResourceUpdate,
    PrePositionedResourceResponse,
)
from app.api.routes.assignments import get_optional_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="", tags=["Evacuation Shelters & Resource Pre-Positioning"])

def _enforce_admin_authorization(current_user: Optional[User], x_user_role: Optional[str]):
    role = current_user.role if current_user else x_user_role
    if role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Only administrative authorities can create or modify evacuation shelters and pre-positioned resources."
        )

def _format_shelter_response(s: EvacuationShelter) -> EvacuationShelterResponse:
    res_list = []
    for r in s.resources:
        res_list.append(PrePositionedResourceResponse(
            id=r.id,
            shelter_id=r.shelter_id,
            risk_zone_id=r.risk_zone_id,
            agency_id=r.agency_id,
            resource_name=r.resource_name,
            resource_category=r.resource_category,
            quantity=r.quantity,
            unit=r.unit,
            status=r.status,
            latitude=r.latitude,
            longitude=r.longitude,
            notes=r.notes,
            created_at=r.created_at,
            updated_at=r.updated_at,
            shelter_name=s.name
        ))
    return EvacuationShelterResponse(
        id=s.id,
        name=s.name,
        shelter_type=s.shelter_type,
        capacity=s.capacity,
        current_occupancy=s.current_occupancy,
        latitude=s.latitude,
        longitude=s.longitude,
        address=s.address,
        status=s.status,
        contact_phone=s.contact_phone,
        facilities=s.facilities,
        created_at=s.created_at,
        updated_at=s.updated_at,
        resources=res_list
    )

def _format_resource_response(r: PrePositionedResource) -> PrePositionedResourceResponse:
    shelter_name = r.shelter.name if r.shelter else None
    return PrePositionedResourceResponse(
        id=r.id,
        shelter_id=r.shelter_id,
        risk_zone_id=r.risk_zone_id,
        agency_id=r.agency_id,
        resource_name=r.resource_name,
        resource_category=r.resource_category,
        quantity=r.quantity,
        unit=r.unit,
        status=r.status,
        latitude=r.latitude,
        longitude=r.longitude,
        notes=r.notes,
        created_at=r.created_at,
        updated_at=r.updated_at,
        shelter_name=shelter_name
    )

# --- Shelters Endpoints ---

@router.get("/shelters", response_model=List[EvacuationShelterResponse])
def list_shelters(
    status_filter: Optional[ShelterStatus] = None,
    db: Session = Depends(get_db)
):
    query = db.query(EvacuationShelter)
    if status_filter:
        query = query.filter(EvacuationShelter.status == status_filter)
    shelters = query.order_by(EvacuationShelter.name.asc()).all()
    return [_format_shelter_response(s) for s in shelters]

@router.get("/shelters/{shelter_id}", response_model=EvacuationShelterResponse)
def get_shelter(shelter_id: str, db: Session = Depends(get_db)):
    s = db.query(EvacuationShelter).filter(EvacuationShelter.id == shelter_id).first()
    if not s:
        raise HTTPException(status_code=404, detail=f"Shelter '{shelter_id}' not found")
    return _format_shelter_response(s)

@router.post("/shelters", response_model=EvacuationShelterResponse, status_code=status.HTTP_201_CREATED)
def create_shelter(
    payload: EvacuationShelterCreate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    shelter = EvacuationShelter(
        name=payload.name,
        shelter_type=payload.shelter_type,
        capacity=payload.capacity,
        current_occupancy=payload.current_occupancy,
        latitude=payload.latitude,
        longitude=payload.longitude,
        address=payload.address,
        status=payload.status,
        contact_phone=payload.contact_phone,
        facilities=payload.facilities,
    )
    db.add(shelter)

    audit = AuditLog(
        actor_user_id=actor_id,
        action="SHELTER_CREATED",
        entity_type="EvacuationShelter",
        entity_id=shelter.id,
        details=f"Created evacuation shelter '{shelter.name}' (Capacity: {shelter.capacity})",
        meta_data=json.dumps({"name": shelter.name, "capacity": shelter.capacity})
    )
    db.add(audit)

    db.commit()
    db.refresh(shelter)
    return _format_shelter_response(shelter)

@router.patch("/shelters/{shelter_id}", response_model=EvacuationShelterResponse)
def update_shelter(
    shelter_id: str,
    payload: EvacuationShelterUpdate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    s = db.query(EvacuationShelter).filter(EvacuationShelter.id == shelter_id).first()
    if not s:
        raise HTTPException(status_code=404, detail=f"Shelter '{shelter_id}' not found")

    update_data = payload.dict(exclude_unset=True)
    for k, v in update_data.items():
        setattr(s, k, v)
    
    # Auto adjust status if occupancy reaches capacity
    if s.current_occupancy >= s.capacity and s.status == ShelterStatus.OPERATIONAL:
        s.status = ShelterStatus.FULL

    audit = AuditLog(
        actor_user_id=actor_id,
        action="SHELTER_UPDATED",
        entity_type="EvacuationShelter",
        entity_id=s.id,
        details=f"Updated evacuation shelter '{s.name}'",
        meta_data=json.dumps(update_data)
    )
    db.add(audit)

    db.commit()
    db.refresh(s)
    return _format_shelter_response(s)

@router.delete("/shelters/{shelter_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_shelter(
    shelter_id: str,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    s = db.query(EvacuationShelter).filter(EvacuationShelter.id == shelter_id).first()
    if not s:
        raise HTTPException(status_code=404, detail=f"Shelter '{shelter_id}' not found")
    db.delete(s)
    db.commit()
    return None


# --- Pre-Positioned Resources Endpoints ---

@router.get("/prepositioned-resources", response_model=List[PrePositionedResourceResponse])
def list_prepositioned_resources(
    category: Optional[str] = None,
    status_filter: Optional[PrePositionedResourceStatus] = None,
    db: Session = Depends(get_db)
):
    query = db.query(PrePositionedResource)
    if category:
        query = query.filter(PrePositionedResource.resource_category == category)
    if status_filter:
        query = query.filter(PrePositionedResource.status == status_filter)
    resources = query.order_by(PrePositionedResource.created_at.desc()).all()
    return [_format_resource_response(r) for r in resources]

@router.post("/prepositioned-resources", response_model=PrePositionedResourceResponse, status_code=status.HTTP_201_CREATED)
def create_prepositioned_resource(
    payload: PrePositionedResourceCreate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    r = PrePositionedResource(
        shelter_id=payload.shelter_id,
        risk_zone_id=payload.risk_zone_id,
        agency_id=payload.agency_id,
        resource_name=payload.resource_name,
        resource_category=payload.resource_category,
        quantity=payload.quantity,
        unit=payload.unit,
        status=payload.status,
        latitude=payload.latitude,
        longitude=payload.longitude,
        notes=payload.notes
    )
    db.add(r)

    audit = AuditLog(
        actor_user_id=actor_id,
        action="PREPOSITIONED_RESOURCE_CREATED",
        entity_type="PrePositionedResource",
        entity_id=r.id,
        details=f"Pre-positioned resource '{r.resource_name}' ({r.quantity} {r.unit})",
        meta_data=json.dumps({"resource_name": r.resource_name, "quantity": r.quantity})
    )
    db.add(audit)

    db.commit()
    db.refresh(r)
    return _format_resource_response(r)

@router.patch("/prepositioned-resources/{resource_id}", response_model=PrePositionedResourceResponse)
def update_prepositioned_resource(
    resource_id: str,
    payload: PrePositionedResourceUpdate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    r = db.query(PrePositionedResource).filter(PrePositionedResource.id == resource_id).first()
    if not r:
        raise HTTPException(status_code=404, detail=f"Pre-positioned resource '{resource_id}' not found")

    update_data = payload.dict(exclude_unset=True)
    for k, v in update_data.items():
        setattr(r, k, v)

    audit = AuditLog(
        actor_user_id=actor_id,
        action="PREPOSITIONED_RESOURCE_UPDATED",
        entity_type="PrePositionedResource",
        entity_id=r.id,
        details=f"Updated pre-positioned resource '{r.resource_name}'",
        meta_data=json.dumps(update_data)
    )
    db.add(audit)

    db.commit()
    db.refresh(r)
    return _format_resource_response(r)

@router.delete("/prepositioned-resources/{resource_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_prepositioned_resource(
    resource_id: str,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    r = db.query(PrePositionedResource).filter(PrePositionedResource.id == resource_id).first()
    if not r:
        raise HTTPException(status_code=404, detail=f"Pre-positioned resource '{resource_id}' not found")
    db.delete(r)
    db.commit()
    return None
