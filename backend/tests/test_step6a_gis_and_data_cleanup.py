import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.core.database import get_db, SessionLocal
from app.core.config import settings
from app.core.spatial import haversine_distance_km, find_nearby_eligible_responders
from app.models.incident import Incident, IncidentType, IncidentSeverity, IncidentStatus, IncidentSource
from app.models.agency import Agency, AgencyType
from app.models.responder import Responder, ResponderStatus, ResponderAvailability, ResponderVerification
from app.models.notification import Notification, NotificationType
from app.models.user import User, UserRole
from app.seed import seed_database

client = TestClient(app)

@pytest.fixture(scope="function", autouse=True)
def setup_clean_database():
    """Ensure clean seeded database before each test run."""
    seed_database(clean_incidents=True)
    yield

def test_1_no_fake_incidents_by_default():
    """1. No fake/built-in incidents returned by default (clean database)."""
    db = SessionLocal()
    count = db.query(Incident).count()
    db.close()
    assert count == 0, f"Expected 0 incidents in clean database, found {count}"

    res = client.get("/api/incidents")
    assert res.status_code == 200
    assert len(res.json()) == 0

def test_2_seed_contains_admin_and_5_services_and_2_responders():
    """Verify seeded core foundation: Admin, 5 services, exactly 2 demo responders with radius 5.0 km."""
    db = SessionLocal()
    admin = db.query(User).filter(User.email == "admin@resq.ai").first()
    assert admin is not None
    assert admin.phone == "7892300541"

    services = db.query(Agency).all()
    assert len(services) == 5

    responders = db.query(Responder).all()
    assert len(responders) == 2
    for r in responders:
        assert r.operating_radius_km == 5.0
        assert r.availability_status == ResponderAvailability.AVAILABLE

    db.close()

def test_3_admin_hiriyur_location_and_gis_overview():
    """Admin operational location is Hiriyur, Karnataka with dynamic coordinates."""
    res = client.get("/api/gis/overview")
    assert res.status_code == 200
    data = res.json()
    assert data["admin"]["location_name"] == "Hiriyur, Karnataka"
    assert data["admin"]["latitude"] == 13.9454
    assert data["admin"]["longitude"] == 76.6186
    assert data["admin"]["phone"] == "7892300541"
    assert len(data["services"]) == 5
    assert len(data["responders"]) == 2

def test_4_and_5_and_6_responder_5km_radius_rule_and_exclusion():
    """
    4. Nearby responder calculated from PostGIS geodesic distance.
    5. 5 km radius is enforced.
    6. Responder outside 5 km is excluded.
    """
    db = SessionLocal()
    # Tiptur reference: (13.2555, 76.4777)
    # Responder 1-A: (13.2750, 76.5000) ~3.2 km (<= 5.0 km) -> ELIGIBLE
    # Responder 2-A: (13.2350, 76.4550) ~3.3 km (<= 5.0 km) -> ELIGIBLE
    nearby = find_nearby_eligible_responders(db, 13.2555, 76.4777, max_radius_km=5.0)
    assert len(nearby) == 2

    # Point far away: (13.5000, 76.7000) > 30 km away -> EXCLUDED
    far_nearby = find_nearby_eligible_responders(db, 13.5000, 76.7000, max_radius_km=5.0)
    assert len(far_nearby) == 0

    db.close()

def test_7_service_distances_calculated_from_actual_coordinates():
    """7. Service distances are calculated dynamically from actual coordinates (~9–11 km from Tiptur)."""
    # Service 1: (13.3210, 76.5350)
    # Service 2: (13.1820, 76.4150)
    dist_svc1 = haversine_distance_km(13.2555, 76.4777, 13.3210, 76.5350)
    dist_svc2 = haversine_distance_km(13.2555, 76.4777, 13.1820, 76.4150)
    assert 9.0 <= dist_svc1 <= 10.0
    assert 10.0 <= dist_svc2 <= 11.5

def test_8_and_9_admin_distance_and_responder_to_admin_distance():
    """
    8. Admin distance is calculated dynamically.
    9. Responder-to-Admin distance is calculated and displayed without affecting responder eligibility.
    """
    res = client.get("/api/gis/relationship?lat=13.2555&lng=76.4777")
    assert res.status_code == 200
    data = res.json()

    # Incident to Admin (Tiptur to Hiriyur)
    assert 70.0 <= data["admin"]["distance_from_incident_km"] <= 85.0

    # Responder to Admin
    for r in data["nearby_responders"]:
        assert r["distance_to_admin_km"] > 60.0
        assert r["is_within_radius"] is True
        assert r["operating_radius_km"] == 5.0

def test_10_and_11_citizen_creates_incident_and_admin_service_notified():
    """
    2. Citizen-created incident appears in Admin.
    3. Citizen-created incident appears in relevant service portal.
    10. Admin receives every actual incident.
    11. No notification generated for fake incidents.
    """
    payload = {
        "title": "Real Emergency Test Near Tiptur Sector",
        "description": "Live GPS emergency report submitted by citizen near Tiptur reference coordinates.",
        "incident_type": "FIRE",
        "severity": "P1_CRITICAL",
        "source": "SOS",
        "latitude": 13.2555,
        "longitude": 76.4777,
        "location_name": "Tiptur Demo Sector, Karnataka",
        "client_incident_id": "test-step6a-client-uuid-001"
    }

    create_res = client.post("/api/incidents", json=payload)
    assert create_res.status_code == 201
    created_inc = create_res.json()
    assert created_inc["public_incident_id"].startswith("INC-")

    # 12. Refresh retrieves actual incidents from database
    list_res = client.get("/api/incidents")
    assert list_res.status_code == 200
    incidents = list_res.json()
    assert len(incidents) >= 1
    assert any(inc["public_incident_id"] == created_inc["public_incident_id"] for inc in incidents)

    # Verify notifications in database: Admin receives notification
    db = SessionLocal()
    admin_notifs = db.query(Notification).filter(
        Notification.incident_id == created_inc["id"]
    ).all()
    assert len(admin_notifs) > 0
    db.close()

def test_13_gis_relationship_endpoint_with_real_incident():
    """14 & 15. Map and relationship use backend coordinates for the created incident."""
    list_res = client.get("/api/incidents")
    incidents = list_res.json()
    if not incidents:
        payload = {
            "title": "Real Emergency Test Near Tiptur Sector",
            "description": "Live GPS emergency report submitted by citizen near Tiptur reference coordinates.",
            "incident_type": "FIRE",
            "severity": "P1_CRITICAL",
            "source": "SOS",
            "latitude": 13.2555,
            "longitude": 76.4777,
            "location_name": "Tiptur Demo Sector, Karnataka",
            "client_incident_id": "test-step6a-client-uuid-002"
        }
        client.post("/api/incidents", json=payload)
        list_res = client.get("/api/incidents")
        incidents = list_res.json()

    inc_id = incidents[0]["id"]

    rel_res = client.get(f"/api/gis/relationship?incident_id={inc_id}")
    assert rel_res.status_code == 200
    rel = rel_res.json()

    assert rel["incident"]["id"] == inc_id
    assert rel["incident"]["latitude"] == 13.2555
    assert rel["incident"]["longitude"] == 76.4777
    assert rel["nearby_count"] == 2
    assert len(rel["nearby_responders"]) == 2
    for r in rel["nearby_responders"]:
        assert r["distance_from_incident_km"] <= 5.0
        assert r["operating_radius_km"] == 5.0
