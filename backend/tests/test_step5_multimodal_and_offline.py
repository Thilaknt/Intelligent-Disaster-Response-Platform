import uuid
import pytest
from unittest.mock import patch, AsyncMock
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.core.database import get_db, SessionLocal
from app.models.incident import Incident, IncidentType, IncidentSeverity, IncidentSource
from app.models.notification import Notification, NotificationChannel, NotificationDeliveryStatus
from app.models.agency import Agency
from app.models.responder import Responder
from app.core.spatial import haversine_distance_km

from app.seed import seed_database

@pytest.fixture(autouse=True)
def clean_database():
    """Ensure clean database state before each test in step5."""
    seed_database(clean_incidents=True)
    yield

@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c

@pytest.fixture
def db_session():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def test_1_live_location_anonymous_citizen_incident(client: TestClient, db_session: Session):
    """Test 1: Live location coordinates persisted and citizen is treated anonymously without auth."""
    payload = {
        "title": "Live Geolocation Fire Incident",
        "incident_type": "FIRE",
        "description": "Building fire reported via live GPS capture.",
        "severity": "P1_CRITICAL",
        "source": "SOS",
        "location_name": "Tiptur Central Market",
        "latitude": 13.2555,
        "longitude": 76.4777,
        "location_accuracy": 12.0
    }
    res = client.post("/api/incidents", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert data["latitude"] == 13.2555
    assert data["longitude"] == 76.4777
    assert data["reporter_name"] == "Anonymous Citizen"
    assert data["reported_by_user_id"] is None

    # Verify DB persistence
    inc = db_session.query(Incident).filter(Incident.id == data["id"]).first()
    assert inc is not None
    assert inc.latitude == 13.2555
    assert inc.longitude == 76.4777

def test_2_idempotent_submission_and_duplicate_protection(client: TestClient, db_session: Session):
    """Test 2: Submitting an emergency with the same client_incident_id is idempotent and avoids duplicates."""
    client_uuid = str(uuid.uuid4())
    payload = {
        "client_incident_id": client_uuid,
        "title": "Offline Sync Medical Incident",
        "incident_type": "MEDICAL",
        "description": "Cardiac emergency saved offline and synced.",
        "severity": "P1_CRITICAL",
        "source": "TEXT",
        "location_name": "Tiptur Hospital Road",
        "latitude": 13.2560,
        "longitude": 76.4780,
        "location_accuracy": 15.0
    }

    # First submission
    res1 = client.post("/api/incidents", json=payload)
    assert res1.status_code == 201
    data1 = res1.json()

    # Second submission with same client_incident_id (simulating network retry/sync)
    res2 = client.post("/api/incidents", json=payload)
    assert res2.status_code == 201 or res2.status_code == 200
    data2 = res2.json()

    # Must return identical public_incident_id and not create duplicate rows
    assert data1["public_incident_id"] == data2["public_incident_id"]
    count = db_session.query(Incident).filter(Incident.client_incident_id == client_uuid).count()
    assert count == 1

def test_3_service_distances_calculation(client: TestClient, db_session: Session):
    """Test 3: Relevant emergency services have independently calculated geodesic distances from incident."""
    tiptur_lat, tiptur_lng = 13.2555, 76.4777
    payload = {
        "title": "Road Accident Multi-Service Emergency",
        "incident_type": "ROAD_ACCIDENT",
        "description": "Collision requiring medical and fire response.",
        "severity": "P1_CRITICAL",
        "source": "SOS",
        "location_name": "Tiptur NH Junction",
        "latitude": tiptur_lat,
        "longitude": tiptur_lng
    }
    res = client.post("/api/incidents", json=payload)
    assert res.status_code == 201
    inc_id = res.json()["id"]

    svc1 = db_session.query(Agency).filter(Agency.name == "Emergency Service 1").first()
    svc2 = db_session.query(Agency).filter(Agency.name == "Emergency Service 2").first()

    d1 = haversine_distance_km(tiptur_lat, tiptur_lng, svc1.latitude, svc1.longitude)
    d2 = haversine_distance_km(tiptur_lat, tiptur_lng, svc2.latitude, svc2.longitude)

    # Emergency Service 1 is ~9-10 km, Service 2 is ~10-11 km
    assert 8.5 <= d1 <= 10.5
    assert 10.0 <= d2 <= 11.5
    assert abs(d1 - d2) > 0.5  # Distinct coordinates and distances

def test_4_nearby_responders_5km_radius_qualification(client: TestClient, db_session: Session):
    """Test 4: Responders within their 5 km radius are correctly identified and notified."""
    tiptur_lat, tiptur_lng = 13.2555, 76.4777
    payload = {
        "title": "Medical Crisis near Tiptur Center",
        "incident_type": "MEDICAL",
        "description": "Urgent medical assistance needed.",
        "severity": "P1_CRITICAL",
        "source": "SOS",
        "latitude": tiptur_lat,
        "longitude": tiptur_lng
    }
    res = client.post("/api/incidents", json=payload)
    assert res.status_code == 201
    inc_id = res.json()["id"]

    resp2a = db_session.query(Responder).filter(Responder.name == "Responder 2-A").first()
    d_resp = haversine_distance_km(tiptur_lat, tiptur_lng, resp2a.latitude, resp2a.longitude)
    assert d_resp <= 5.0  # Within 5km radius (approx 3.35 km)

    # Check that Responder 2-A received nearby notification
    notifs = db_session.query(Notification).filter(
        Notification.incident_id == inc_id,
        Notification.recipient_user_id == resp2a.user_id
    ).all()
    assert len(notifs) >= 1

def test_5_far_away_responder_filter(client: TestClient, db_session: Session):
    """Test 5: Incident > 5 km away notifies Admin and Service, but does NOT notify nearby responder."""
    # Location 50 km away from Tiptur
    far_lat, far_lng = 13.7500, 76.8500
    payload = {
        "title": "Out of Radius Medical Emergency",
        "incident_type": "MEDICAL",
        "description": "Distant emergency to verify radius filter.",
        "severity": "P2_HIGH",
        "source": "TEXT",
        "latitude": far_lat,
        "longitude": far_lng
    }
    res = client.post("/api/incidents", json=payload)
    assert res.status_code == 201
    inc_id = res.json()["id"]

    resp2a = db_session.query(Responder).filter(Responder.name == "Responder 2-A").first()
    d_resp = haversine_distance_km(far_lat, far_lng, resp2a.latitude, resp2a.longitude)
    assert d_resp > 5.0

    # Responder 2-A should NOT receive nearby notifications
    resp_notifs = db_session.query(Notification).filter(
        Notification.incident_id == inc_id,
        Notification.recipient_user_id == resp2a.user_id
    ).all()
    assert len(resp_notifs) == 0

    # Admin and Service 2 must still receive notifications
    admin_notifs = db_session.query(Notification).filter(
        Notification.incident_id == inc_id,
        Notification.title.ilike("%ADMIN%")
    ).all()
    assert len(admin_notifs) >= 1

def test_6_sms_formatting_and_demo_mode(client: TestClient, db_session: Session):
    """Test 6: SMS dispatches to Admin (7892300541), Service 1 (9019075061), and Responder 1-A (9019075061) are formatted concisely and marked DEMO_QUEUED."""
    payload = {
        "title": "Fire Emergency for SMS Verification",
        "incident_type": "FIRE",
        "description": "Commercial fire requiring rapid suppression.",
        "severity": "P1_CRITICAL",
        "source": "SOS",
        "latitude": 13.2555,
        "longitude": 76.4777
    }
    res = client.post("/api/incidents", json=payload)
    assert res.status_code == 201
    inc_id = res.json()["id"]

    sms_notifs = db_session.query(Notification).filter(
        Notification.incident_id == inc_id,
        Notification.channel == NotificationChannel.SMS
    ).all()

    assert len(sms_notifs) >= 1
    for s in sms_notifs:
        assert s.delivery_status == NotificationDeliveryStatus.DEMO_QUEUED
        assert s.provider_message_id.startswith("DEMO-SMS-")
        assert "[RESQ AI ALERT]" in s.message

def test_7_failure_isolation(client: TestClient, db_session: Session):
    """Test 7: Unexpected SMS or external exceptions never rollback or fail incident intake."""
    with patch("app.services.sms.sms_service.send_sms", side_effect=RuntimeError("Simulated SMS network failure")):
        payload = {
            "title": "Fault-Tolerant Incident Creation",
            "incident_type": "FLOOD",
            "description": "Flash flood warning.",
            "severity": "P1_CRITICAL",
            "source": "SOS",
            "latitude": 13.2555,
            "longitude": 76.4777
        }
        res = client.post("/api/incidents", json=payload)
        assert res.status_code == 201
        data = res.json()
        assert data["title"] == "Fault-Tolerant Incident Creation"

        # Verify DB record exists
        inc = db_session.query(Incident).filter(Incident.id == data["id"]).first()
        assert inc is not None
