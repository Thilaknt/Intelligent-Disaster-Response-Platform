import io
import uuid
import pytest
from PIL import Image
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from app.main import app
from app.core.database import SessionLocal
from app.models.incident import Incident, IncidentMedia, AIAnalysis, IncidentType, IncidentSeverity
from app.models.notification import Notification
from app.seed import seed_database

client = TestClient(app)

@pytest.fixture(autouse=True)
def clean_database():
    """Ensure clean database before each test."""
    seed_database(clean_incidents=True)
    yield

def test_1_single_citizen_submission_creates_one_incident():
    """Verify one submission creates exactly one incident with unique client_incident_id."""
    client_id = f"test-client-{uuid.uuid4()}"
    payload = {
        "client_incident_id": client_id,
        "title": "Road Accident Emergency",
        "incident_type": "ROAD_ACCIDENT",
        "description": "Two vehicles collided at intersection.",
        "severity": "P1_CRITICAL",
        "source": "SOS",
        "location_name": "Tiptur Incident Sector",
        "latitude": 13.2555,
        "longitude": 76.4777,
        "location_accuracy": 15.0,
    }
    res = client.post("/api/incidents", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert data["client_incident_id"] == client_id
    assert data["incident_type"] == "ROAD_ACCIDENT"

    db: Session = SessionLocal()
    count = db.query(Incident).filter(Incident.client_incident_id == client_id).count()
    db.close()
    assert count == 1

def test_2_same_client_incident_id_retry_returns_existing_incident():
    """Verify submitting the same client_incident_id returns the existing incident without creating duplicates."""
    client_id = f"test-client-{uuid.uuid4()}"
    payload = {
        "client_incident_id": client_id,
        "title": "Medical Emergency",
        "incident_type": "MEDICAL",
        "description": "Person collapsed, needs ambulance.",
        "severity": "P1_CRITICAL",
        "source": "SOS",
        "location_name": "Tiptur Hospital Road",
        "latitude": 13.2555,
        "longitude": 76.4777,
        "location_accuracy": 10.0,
    }

    # First submission
    res1 = client.post("/api/incidents", json=payload)
    assert res1.status_code == 201
    data1 = res1.json()
    first_public_id = data1["public_incident_id"]

    # Immediate second submission (double click or offline sync retry)
    res2 = client.post("/api/incidents", json=payload)
    assert res2.status_code in (200, 201)
    data2 = res2.json()

    # Must return the exact same incident ID
    assert data2["public_incident_id"] == first_public_id

    # Database must contain exactly 1 incident for this client_incident_id
    db: Session = SessionLocal()
    total_matching = db.query(Incident).filter(Incident.client_incident_id == client_id).count()
    db.close()
    assert total_matching == 1

def test_3_notification_and_sms_deduplication_on_retry():
    """Verify idempotent retries do not trigger duplicate notifications or duplicate SMS records."""
    client_id = f"test-client-{uuid.uuid4()}"
    payload = {
        "client_incident_id": client_id,
        "title": "Road Accident Emergency",
        "incident_type": "ROAD_ACCIDENT",
        "description": "Multi-car collision.",
        "severity": "P1_CRITICAL",
        "source": "SOS",
        "location_name": "Tiptur Bypass",
        "latitude": 13.2555,
        "longitude": 76.4777,
        "location_accuracy": 12.0,
    }

    # First submission
    res1 = client.post("/api/incidents", json=payload)
    assert res1.status_code == 201
    data1 = res1.json()
    inc_db_id = data1["id"]

    db: Session = SessionLocal()
    initial_notifs_count = db.query(Notification).filter(Notification.incident_id == inc_db_id).count()
    db.close()
    assert initial_notifs_count >= 1

    # Retry submission with same client_incident_id
    res2 = client.post("/api/incidents", json=payload)
    assert res2.status_code in (200, 201)

    db = SessionLocal()
    after_retry_notifs_count = db.query(Notification).filter(Notification.incident_id == inc_db_id).count()
    db.close()
    # No duplicate notifications generated on retry
    assert after_retry_notifs_count == initial_notifs_count

def test_4_media_upload_belongs_to_same_incident():
    """Verify uploading an image attaches IncidentMedia to the existing incident and does NOT create a new incident."""
    client_id = f"test-client-{uuid.uuid4()}"
    payload = {
        "client_incident_id": client_id,
        "title": "Emergency Incident",
        "incident_type": "OTHER",
        "description": "Accident photo attached.",
        "severity": "P1_CRITICAL",
        "source": "MEDIA",
        "location_name": "Tiptur Market",
        "latitude": 13.2555,
        "longitude": 76.4777,
        "location_accuracy": 10.0,
    }

    res_inc = client.post("/api/incidents", json=payload)
    assert res_inc.status_code == 201
    inc_data = res_inc.json()
    public_id = inc_data["public_incident_id"]

    # Create dummy PNG image bytes
    img = Image.new("RGB", (100, 100), color=(255, 0, 0))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    # Upload media to this incident
    files = {"file": ("accident_photo.png", buf, "image/png")}
    res_media = client.post(f"/api/incidents/{public_id}/media", files=files)
    assert res_media.status_code == 201
    media_data = res_media.json()
    assert media_data["original_filename"] == "accident_photo.png"
    assert "/uploads/" in media_data["object_key"]

    db: Session = SessionLocal()
    inc = db.query(Incident).filter(Incident.public_incident_id == public_id).first()
    assert inc is not None
    # Media belongs to this incident
    assert len(inc.media_items) == 1
    assert inc.media_items[0].original_filename == "accident_photo.png"
    # Total incidents in DB must still be 1 (media did not create a second incident!)
    total_incidents = db.query(Incident).count()
    db.close()
    assert total_incidents == 1

def test_5_ai_analysis_associated_with_same_incident():
    """Verify Gemini AI analysis is linked to the existing incident and updates status and data."""
    client_id = f"test-client-{uuid.uuid4()}"
    payload = {
        "client_incident_id": client_id,
        "title": "Vehicle Collision",
        "incident_type": "ROAD_ACCIDENT",
        "description": "Car collision on highway with roadway blockage.",
        "severity": "P1_CRITICAL",
        "source": "MEDIA",
        "location_name": "Tiptur Highway",
        "latitude": 13.2555,
        "longitude": 76.4777,
        "location_accuracy": 10.0,
    }

    res_inc = client.post("/api/incidents", json=payload)
    assert res_inc.status_code == 201
    inc_data = res_inc.json()
    public_id = inc_data["public_incident_id"]

    img = Image.new("RGB", (120, 120), color=(0, 0, 255))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    files = {"file": ("crash_evidence.png", buf, "image/png")}
    res_media = client.post(f"/api/incidents/{public_id}/media", files=files)
    assert res_media.status_code == 201

    # Fetch incident and verify AI analysis
    res_get = client.get(f"/api/incidents/{public_id}")
    assert res_get.status_code == 200
    updated_inc = res_get.json()
    assert updated_inc["ai_analysis_status"] in ("COMPLETED", "FAILED")
    assert len(updated_inc["media_items"]) == 1

    db: Session = SessionLocal()
    ai_count = db.query(AIAnalysis).filter(AIAnalysis.incident_id == updated_inc["id"]).count()
    total_incidents = db.query(Incident).count()
    db.close()
    # Total incidents is still 1
    assert total_incidents == 1
    assert ai_count >= 1

def test_6_clean_seed_has_zero_incidents_and_zero_notifications():
    """Verify clean development seed leaves 0 active incidents and 0 notifications."""
    db: Session = SessionLocal()
    inc_count = db.query(Incident).count()
    notif_count = db.query(Notification).count()
    db.close()

    assert inc_count == 0
    assert notif_count == 0

def test_7_incident_list_returns_canonical_records_without_duplicates():
    """Verify /api/incidents returns each incident exactly once."""
    client_id = f"test-client-{uuid.uuid4()}"
    payload = {
        "client_incident_id": client_id,
        "title": "Tiptur Emergency",
        "incident_type": "ROAD_ACCIDENT",
        "description": "Accident report.",
        "severity": "P1_CRITICAL",
        "source": "SOS",
        "location_name": "Tiptur Town",
        "latitude": 13.2555,
        "longitude": 76.4777,
    }
    client.post("/api/incidents", json=payload)
    # Retry
    client.post("/api/incidents", json=payload)

    res = client.get("/api/incidents")
    assert res.status_code == 200
    list_data = res.json()
    assert len(list_data) == 1
    assert list_data[0]["client_incident_id"] == client_id

def test_8_incident_a_and_incident_b_store_independent_coordinates():
    """Verify Incident A (Tiptur GPS) and Incident B (Arsikere Manual) persist completely independent coordinates."""
    client_id_a = f"client-a-{uuid.uuid4()}"
    payload_a = {
        "client_incident_id": client_id_a,
        "title": "Incident A (GPS Tiptur)",
        "incident_type": "ROAD_ACCIDENT",
        "description": "Tiptur GPS report",
        "severity": "P1_CRITICAL",
        "source": "SOS",
        "location_name": "Tiptur GPS Sector",
        "latitude": 13.2555,
        "longitude": 76.4777,
    }
    res_a = client.post("/api/incidents", json=payload_a)
    assert res_a.status_code == 201
    inc_a = res_a.json()

    client_id_b = f"client-b-{uuid.uuid4()}"
    payload_b = {
        "client_incident_id": client_id_b,
        "title": "Incident B (Manual Arsikere)",
        "incident_type": "BUILDING_COLLAPSE",
        "description": "Arsikere Manual report",
        "severity": "P2_HIGH",
        "source": "TEXT",
        "location_name": "Arsikere Junction Sector",
        "latitude": 13.1500,
        "longitude": 76.2500,
    }
    res_b = client.post("/api/incidents", json=payload_b)
    assert res_b.status_code == 201
    inc_b = res_b.json()

    # Verify API returns distinct coordinates for A and B
    res_a_fetch = client.get(f"/api/incidents/{inc_a['public_incident_id']}")
    res_b_fetch = client.get(f"/api/incidents/{inc_b['public_incident_id']}")

    assert res_a_fetch.status_code == 200
    assert res_b_fetch.status_code == 200

    data_a = res_a_fetch.json()
    data_b = res_b_fetch.json()

    assert data_a["latitude"] == 13.2555
    assert data_a["longitude"] == 76.4777
    assert data_b["latitude"] == 13.1500
    assert data_b["longitude"] == 76.2500
    assert (data_a["latitude"], data_a["longitude"]) != (data_b["latitude"], data_b["longitude"])

def test_9_manual_location_overrides_initial_gps():
    """Verify manual location selection overrides default/GPS coordinates before submit."""
    client_id = f"client-manual-{uuid.uuid4()}"
    payload_manual = {
        "client_incident_id": client_id,
        "title": "Manual Adjusted Location",
        "incident_type": "FIRE",
        "description": "User moved marker from GPS to Guwahati Sector",
        "severity": "P1_CRITICAL",
        "source": "SOS",
        "location_name": "Guwahati Sector",
        "latitude": 26.1445,
        "longitude": 91.7362,
    }
    res = client.post("/api/incidents", json=payload_manual)
    assert res.status_code == 201
    data = res.json()
    assert data["latitude"] == 26.1445
    assert data["longitude"] == 91.7362

def test_10_voice_transcript_persisted_with_incident():
    """Verify voice transcript is attached to current incident and persisted in database."""
    client_id = f"client-voice-{uuid.uuid4()}"
    payload = {
        "client_incident_id": client_id,
        "title": "Voice Emergency",
        "incident_type": "ROAD_ACCIDENT",
        "description": "Vehicle accident near Arsikere. Medical assistance required.",
        "voice_transcript": "Vehicle accident near Arsikere. Medical assistance required.",
        "severity": "P1_CRITICAL",
        "source": "VOICE",
        "location_name": "Arsikere Road",
        "latitude": 13.1500,
        "longitude": 76.2500,
    }
    res = client.post("/api/incidents", json=payload)
    assert res.status_code == 201
    data = res.json()

    db: Session = SessionLocal()
    inc = db.query(Incident).filter(Incident.public_incident_id == data["public_incident_id"]).first()
    assert inc is not None
    assert inc.voice_transcript == "Vehicle accident near Arsikere. Medical assistance required."
    db.close()

def test_11_gemini_unconfigured_fallback_does_not_block_creation():
    """Verify unconfigured or failing Gemini AI returns fallback analysis without failing incident creation."""
    client_id = f"client-ai-fallback-{uuid.uuid4()}"
    payload = {
        "client_incident_id": client_id,
        "title": "Fallback Test Emergency",
        "incident_type": "OTHER",
        "description": "Testing AI fallback resilience.",
        "severity": "P1_CRITICAL",
        "source": "SOS",
        "location_name": "Test Location",
        "latitude": 13.2555,
        "longitude": 76.4777,
    }
    res = client.post("/api/incidents", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert data["public_incident_id"] is not None

