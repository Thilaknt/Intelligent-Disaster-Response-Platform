import json
import logging
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Header, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_access_token
from app.core.spatial import haversine_distance_km
from app.core.websocket import websocket_manager
from app.models.risk_zone import RiskZone, RiskType, RiskSeverity
from app.models.user import User, UserRole
from app.models.audit_log import AuditLog
from app.schemas.risk_zone import RiskZoneCreate, RiskZoneUpdate, RiskZoneResponse
from app.api.routes.assignments import get_optional_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/risk-zones", tags=["Risk Intelligence"])

def _enforce_admin_authorization(current_user: Optional[User], x_user_role: Optional[str]):
    role = current_user.role if current_user else x_user_role
    if role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Only administrative dispatchers can manage risk zones."
        )

@router.get("", response_model=List[RiskZoneResponse])
def list_risk_zones(
    risk_type: Optional[RiskType] = Query(None),
    severity: Optional[RiskSeverity] = Query(None),
    active_only: Optional[bool] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(RiskZone)
    if risk_type:
        query = query.filter(RiskZone.risk_type == risk_type)
    if severity:
        query = query.filter(RiskZone.severity == severity)
    if active_only is not None:
        query = query.filter(RiskZone.active == active_only)
    
    zones = query.order_by(RiskZone.created_at.desc()).all()
    return zones

@router.get("/spatial-check", response_model=List[RiskZoneResponse])
def spatial_check_risk_zones(
    latitude: float = Query(...),
    longitude: float = Query(...),
    db: Session = Depends(get_db)
):
    """
    Spatial lookup to identify active risk zones containing the provided geographic coordinates.
    """
    active_zones = db.query(RiskZone).filter(RiskZone.active == True).all()
    matched = []
    for zone in active_zones:
        dist_km = haversine_distance_km(latitude, longitude, zone.latitude, zone.longitude)
        if dist_km <= (zone.radius_km or 2.5):
            matched.append(zone)
    return matched

@router.get("/{zone_id}", response_model=RiskZoneResponse)
def get_risk_zone(zone_id: str, db: Session = Depends(get_db)):
    zone = db.query(RiskZone).filter(RiskZone.id == zone_id).first()
    if not zone:
        raise HTTPException(status_code=404, detail=f"Risk zone '{zone_id}' not found")
    return zone

@router.post("", response_model=RiskZoneResponse, status_code=status.HTTP_201_CREATED)
async def create_risk_zone(
    payload: RiskZoneCreate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    zone = RiskZone(
        name=payload.name,
        risk_type=payload.risk_type,
        severity=payload.severity,
        latitude=payload.latitude,
        longitude=payload.longitude,
        radius_km=payload.radius_km,
        geometry_geojson=payload.geometry_geojson,
        description=payload.description,
        active=payload.active,
        source=payload.source or "DEMO / SIMULATED RISK ZONE",
    )
    db.add(zone)

    audit = AuditLog(
        actor_user_id=actor_id,
        action="RISK_ZONE_CREATED",
        entity_type="RiskZone",
        entity_id=zone.id,
        details=f"Created risk zone '{zone.name}' (Type: {zone.risk_type.value}, Severity: {zone.severity.value})",
        meta_data=json.dumps({
            "name": zone.name,
            "risk_type": zone.risk_type.value,
            "severity": zone.severity.value,
            "latitude": zone.latitude,
            "longitude": zone.longitude,
        })
    )
    db.add(audit)

    db.commit()
    db.refresh(zone)

    try:
        await websocket_manager.broadcast({
            "event": "risk_zone.created",
            "timestamp": datetime.utcnow().isoformat(),
            "risk_zone": {
                "id": zone.id,
                "name": zone.name,
                "risk_type": zone.risk_type.value,
                "severity": zone.severity.value,
                "active": zone.active,
            }
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on risk_zone.created: {ws_err}")

    return zone

@router.patch("/{zone_id}", response_model=RiskZoneResponse)
async def update_risk_zone(
    zone_id: str,
    payload: RiskZoneUpdate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    zone = db.query(RiskZone).filter(RiskZone.id == zone_id).first()
    if not zone:
        raise HTTPException(status_code=404, detail=f"Risk zone '{zone_id}' not found")

    update_data = payload.dict(exclude_unset=True)
    for k, v in update_data.items():
        setattr(zone, k, v)
    zone.updated_at = datetime.utcnow()

    audit = AuditLog(
        actor_user_id=actor_id,
        action="RISK_ZONE_UPDATED",
        entity_type="RiskZone",
        entity_id=zone.id,
        details=f"Updated risk zone '{zone.name}'",
        meta_data=json.dumps(update_data, default=str)
    )
    db.add(audit)

    db.commit()
    db.refresh(zone)

    try:
        await websocket_manager.broadcast({
            "event": "risk_zone.updated",
            "timestamp": datetime.utcnow().isoformat(),
            "risk_zone": {
                "id": zone.id,
                "name": zone.name,
                "active": zone.active,
            }
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on risk_zone.updated: {ws_err}")

    return zone

@router.delete("/{zone_id}", status_code=status.HTTP_200_OK)
async def delete_risk_zone(
    zone_id: str,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    zone = db.query(RiskZone).filter(RiskZone.id == zone_id).first()
    if not zone:
        raise HTTPException(status_code=404, detail=f"Risk zone '{zone_id}' not found")

    zone_name = zone.name
    db.delete(zone)

    audit = AuditLog(
        actor_user_id=actor_id,
        action="RISK_ZONE_DELETED",
        entity_type="RiskZone",
        entity_id=zone_id,
        details=f"Deleted risk zone '{zone_name}'",
        meta_data=json.dumps({"zone_id": zone_id, "name": zone_name})
    )
    db.add(audit)

    db.commit()

    try:
        await websocket_manager.broadcast({
            "event": "risk_zone.deleted",
            "timestamp": datetime.utcnow().isoformat(),
            "risk_zone": {"id": zone_id, "name": zone_name}
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on risk_zone.deleted: {ws_err}")

    return {"message": f"Risk zone '{zone_name}' deleted successfully", "id": zone_id}
