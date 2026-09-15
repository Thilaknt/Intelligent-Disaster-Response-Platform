import logging
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.config import settings
from app.core.spatial import haversine_distance_km, find_nearby_eligible_responders
from app.models.agency import Agency
from app.models.responder import Responder, ResponderStatus, ResponderAvailability, ResponderVerification
from app.models.incident import Incident
from app.models.user import User, UserRole

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/gis", tags=["GIS"])

@router.get("/overview")
def get_gis_overview(db: Session = Depends(get_db)) -> Dict[str, Any]:
    """
    Authoritative backend GIS operational overview.
    Provides verified locations for:
      - Admin Command Center (Hiriyur, Karnataka)
      - Tiptur Demonstration Reference Point
      - Registered Emergency Services
      - Registered Responders with dynamic Responder -> Admin geodesic distances
    """
    admin_user = db.query(User).filter(User.email == "admin@resq.ai").first() or db.query(User).filter(User.role == UserRole.ADMIN).first()
    admin_phone = admin_user.phone if admin_user and admin_user.phone else settings.ADMIN_CONTACT_PHONE

    admin_node = {
        "id": "admin-hiriyur",
        "name": "Admin Command Center",
        "role": "ADMIN",
        "location_name": settings.ADMIN_LOCATION_NAME,
        "latitude": settings.ADMIN_LATITUDE,
        "longitude": settings.ADMIN_LONGITUDE,
        "phone": admin_phone,
    }

    reference_node = {
        "name": settings.TIPTUR_DEMO_LOCATION_NAME,
        "latitude": settings.TIPTUR_DEMO_LATITUDE,
        "longitude": settings.TIPTUR_DEMO_LONGITUDE,
    }

    # Fetch all emergency services
    agencies = db.query(Agency).filter(Agency.latitude.isnot(None), Agency.longitude.isnot(None)).all()
    services_nodes = []
    for ag in agencies:
        dist_to_admin = round(
            haversine_distance_km(ag.latitude, ag.longitude, settings.ADMIN_LATITUDE, settings.ADMIN_LONGITUDE),
            2
        )
        services_nodes.append({
            "id": ag.id,
            "registration_id": ag.registration_id,
            "name": ag.name,
            "type": ag.agency_type.value if hasattr(ag.agency_type, "value") else str(ag.agency_type),
            "contact_phone": ag.contact_phone,
            "latitude": ag.latitude,
            "longitude": ag.longitude,
            "operating_region": ag.operating_region,
            "distance_to_admin_km": dist_to_admin,
            "capabilities": [c.capability for c in (ag.capabilities or [])],
        })

    # Fetch all active responders
    responders = db.query(Responder).filter(Responder.latitude.isnot(None), Responder.longitude.isnot(None)).all()
    responders_nodes = []
    for r in responders:
        dist_to_admin = round(
            haversine_distance_km(r.latitude, r.longitude, settings.ADMIN_LATITUDE, settings.ADMIN_LONGITUDE),
            2
        )
        responders_nodes.append({
            "id": r.id,
            "name": r.name,
            "role": r.role,
            "designation": r.designation,
            "agency_id": r.agency_id,
            "agency_name": r.agency.name if r.agency else "Independent",
            "phone": r.phone,
            "latitude": r.latitude,
            "longitude": r.longitude,
            "operating_radius_km": r.operating_radius_km or 5.0,
            "availability_status": r.availability_status.value if hasattr(r.availability_status, "value") else str(r.availability_status),
            "distance_to_admin_km": dist_to_admin,
            "capabilities": [c.capability for c in (r.capabilities or [])],
        })

    # Fetch active risk zones
    from app.models.risk_zone import RiskZone
    risk_zones = db.query(RiskZone).filter(RiskZone.active == True).all()
    risk_zones_nodes = []
    for rz in risk_zones:
        risk_zones_nodes.append({
            "id": rz.id,
            "name": rz.name,
            "risk_type": rz.risk_type.value if hasattr(rz.risk_type, "value") else str(rz.risk_type),
            "severity": rz.severity.value if hasattr(rz.severity, "value") else str(rz.severity),
            "latitude": rz.latitude,
            "longitude": rz.longitude,
            "radius_km": rz.radius_km,
            "description": rz.description,
            "active": rz.active,
            "source": rz.source,
        })

    # Fetch evacuation shelters
    from app.models.shelter import EvacuationShelter, PrePositionedResource
    shelters = db.query(EvacuationShelter).all()
    shelters_nodes = []
    for s in shelters:
        shelters_nodes.append({
            "id": s.id,
            "name": s.name,
            "shelter_type": s.shelter_type,
            "capacity": s.capacity,
            "current_occupancy": s.current_occupancy,
            "latitude": s.latitude,
            "longitude": s.longitude,
            "address": s.address,
            "status": s.status.value if hasattr(s.status, "value") else str(s.status),
            "contact_phone": s.contact_phone,
            "facilities": s.facilities,
        })

    # Fetch pre-positioned resources
    resources = db.query(PrePositionedResource).all()
    resources_nodes = []
    for res in resources:
        resources_nodes.append({
            "id": res.id,
            "shelter_id": res.shelter_id,
            "shelter_name": res.shelter.name if res.shelter else None,
            "resource_name": res.resource_name,
            "resource_category": res.resource_category,
            "quantity": res.quantity,
            "unit": res.unit,
            "status": res.status.value if hasattr(res.status, "value") else str(res.status),
            "latitude": res.latitude,
            "longitude": res.longitude,
            "notes": res.notes,
        })

    return {
        "admin": admin_node,
        "reference": reference_node,
        "services": services_nodes,
        "responders": responders_nodes,
        "risk_zones": risk_zones_nodes,
        "shelters": shelters_nodes,
        "prepositioned_resources": resources_nodes,
    }

@router.get("/relationship")
def get_geographic_relationship(
    incident_id: Optional[str] = Query(None, description="Public incident ID or UUID"),
    lat: Optional[float] = Query(None, description="Optional override latitude"),
    lng: Optional[float] = Query(None, description="Optional override longitude"),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Computes dynamic geographic relationships for an incident:
      - Incident -> Admin distance (geodesic km)
      - Incident -> Each Emergency Service distance (geodesic km)
      - Incident -> Nearby Responders (<= operating_radius_km, default 5.0 km)
      - Responder -> Admin distance (geodesic km, for operational overview)
    """
    target_lat = lat
    target_lng = lng
    incident_info = None

    if incident_id:
        inc = db.query(Incident).filter(
            (Incident.id == incident_id) | (Incident.public_incident_id == incident_id)
        ).first()
        if inc:
            target_lat = inc.latitude
            target_lng = inc.longitude
            incident_info = {
                "id": inc.id,
                "public_incident_id": inc.public_incident_id,
                "title": inc.title,
                "type": inc.incident_type.value if hasattr(inc.incident_type, "value") else str(inc.incident_type),
                "severity": inc.severity.value if hasattr(inc.severity, "value") else str(inc.severity),
                "status": inc.status.value if hasattr(inc.status, "value") else str(inc.status),
                "location_name": inc.location_name,
                "latitude": inc.latitude,
                "longitude": inc.longitude,
            }

    # If neither incident nor explicit lat/lng provided, use Tiptur demo coordinates
    if target_lat is None or target_lng is None:
        target_lat = settings.TIPTUR_DEMO_LATITUDE
        target_lng = settings.TIPTUR_DEMO_LONGITUDE

    # 1. Incident -> Admin Distance
    admin_dist_km = round(
        haversine_distance_km(target_lat, target_lng, settings.ADMIN_LATITUDE, settings.ADMIN_LONGITUDE),
        2
    )

    admin_node = {
        "name": "Admin Command Center",
        "location_name": settings.ADMIN_LOCATION_NAME,
        "latitude": settings.ADMIN_LATITUDE,
        "longitude": settings.ADMIN_LONGITUDE,
        "distance_from_incident_km": admin_dist_km,
        "phone": settings.ADMIN_CONTACT_PHONE,
    }

    # 2. Incident -> Services Distance
    agencies = db.query(Agency).filter(Agency.latitude.isnot(None), Agency.longitude.isnot(None)).all()
    services_list = []
    for ag in agencies:
        dist_from_incident = round(
            haversine_distance_km(target_lat, target_lng, ag.latitude, ag.longitude),
            2
        )
        services_list.append({
            "id": ag.id,
            "registration_id": ag.registration_id,
            "name": ag.name,
            "type": ag.agency_type.value if hasattr(ag.agency_type, "value") else str(ag.agency_type),
            "contact_phone": ag.contact_phone,
            "latitude": ag.latitude,
            "longitude": ag.longitude,
            "distance_from_incident_km": dist_from_incident,
            "capabilities": [c.capability for c in (ag.capabilities or [])],
        })
    services_list.sort(key=lambda s: s["distance_from_incident_km"])

    # 3. Incident -> Nearby Responders (<= operating_radius_km, 5.0 km)
    responders = db.query(Responder).filter(Responder.latitude.isnot(None), Responder.longitude.isnot(None)).all()
    nearby_responders = []
    excluded_responders = []

    for r in responders:
        dist_from_incident = round(
            haversine_distance_km(target_lat, target_lng, r.latitude, r.longitude),
            2
        )
        dist_to_admin = round(
            haversine_distance_km(r.latitude, r.longitude, settings.ADMIN_LATITUDE, settings.ADMIN_LONGITUDE),
            2
        )
        radius = r.operating_radius_km or 5.0
        r_data = {
            "id": r.id,
            "name": r.name,
            "role": r.role,
            "designation": r.designation,
            "agency_id": r.agency_id,
            "agency_name": r.agency.name if r.agency else "Independent",
            "phone": r.phone,
            "latitude": r.latitude,
            "longitude": r.longitude,
            "operating_radius_km": radius,
            "availability_status": r.availability_status.value if hasattr(r.availability_status, "value") else str(r.availability_status),
            "distance_from_incident_km": dist_from_incident,
            "distance_to_admin_km": dist_to_admin,
            "is_within_radius": dist_from_incident <= radius,
        }

        if dist_from_incident <= radius:
            nearby_responders.append(r_data)
        else:
            excluded_responders.append(r_data)

    nearby_responders.sort(key=lambda r: r["distance_from_incident_km"])
    excluded_responders.sort(key=lambda r: r["distance_from_incident_km"])

    return {
        "incident": incident_info or {
            "location_name": "Tiptur Demo Reference",
            "latitude": target_lat,
            "longitude": target_lng,
        },
        "admin": admin_node,
        "services": services_list,
        "nearby_responders": nearby_responders,
        "excluded_responders": excluded_responders,
        "nearby_count": len(nearby_responders),
    }
