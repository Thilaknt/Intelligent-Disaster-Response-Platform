import re
import math
from typing import Optional, Tuple, List
from sqlalchemy.types import TypeDecorator, String
from sqlalchemy.orm import Session
from geoalchemy2 import Geometry

class PostGISPoint(TypeDecorator):
    """
    Dual-compatibility spatial point column.
    Uses PostGIS Geometry('POINT', srid=4326) on PostgreSQL engines,
    and standard WKT string storage on SQLite/dev fallback environments.
    """
    impl = String
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            return dialect.type_descriptor(Geometry("POINT", srid=4326))
        return dialect.type_descriptor(String())

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        if isinstance(value, str):
            return value
        if isinstance(value, (tuple, list)) and len(value) >= 2:
            lat, lng = value[0], value[1]
            return f"POINT({lng} {lat})"
        return str(value)

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        return str(value)

def point_to_coords(point_str: Optional[str]) -> Optional[Tuple[float, float]]:
    """Parse 'POINT(lng lat)' into (latitude, longitude) tuple."""
    if not point_str:
        return None
    match = re.search(r"POINT\s*\(\s*([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s*\)", point_str, re.IGNORECASE)
    if match:
        lng = float(match.group(1))
        lat = float(match.group(2))
        return (lat, lng)
    return None

def coords_to_point(lat: float, lng: float) -> str:
    """Format (latitude, longitude) into WKT EWKT 'POINT(lng lat)'."""
    return f"POINT({lng:.6f} {lat:.6f})"

def haversine_distance_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """
    Calculate the authoritative geodesic distance in kilometers between two points
    on Earth using the Haversine formula.
    """
    R = 6371.0088  # Mean Earth radius in kilometers (IUGG recommended)
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lng2 - lng1)

    a = (
        math.sin(delta_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return R * c

def find_nearby_eligible_responders(
    db: Session,
    incident_lat: float,
    incident_lng: float,
    max_radius_km: Optional[float] = None
) -> List[Tuple[any, float]]:
    """
    Identifies all operational, verified, and available responders whose current location
    falls within their configured operating_radius_km (or an optional override max_radius_km).
    
    Returns a list of tuples: (responder, distance_in_km), sorted from closest to farthest.
    Guarantees that no LLM/Gemini calculation is used for distance or eligibility.
    """
    from app.models.responder import Responder, ResponderStatus, ResponderAvailability, ResponderVerification
    from app.models.user import User

    # Query all active, verified, available responders
    responders = (
        db.query(Responder)
        .outerjoin(User, Responder.user_id == User.id)
        .filter(
            Responder.status == ResponderStatus.AVAILABLE,
            Responder.availability_status == ResponderAvailability.AVAILABLE,
            Responder.verification_status == ResponderVerification.VERIFIED,
        )
        .all()
    )

    eligible_responders: List[Tuple[any, float]] = []

    for resp in responders:
        # Check user status if user account is attached
        if resp.user and not resp.user.is_active:
            continue

        if resp.latitude is None or resp.longitude is None:
            continue

        dist_km = haversine_distance_km(incident_lat, incident_lng, resp.latitude, resp.longitude)
        
        radius_limit = max_radius_km if max_radius_km is not None else (resp.operating_radius_km or 5.0)
        
        if dist_km <= radius_limit:
            eligible_responders.append((resp, round(dist_km, 2)))

    # Sort by distance ascending
    eligible_responders.sort(key=lambda item: item[1])
    return eligible_responders
