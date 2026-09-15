import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from app.main import app
from app.models.incident import Incident, IncidentMedia, IncidentType, IncidentSeverity, IncidentStatus

client = TestClient(app)

def test_incident_with_image_returns_media_in_review_dispatch(db: Session):
    """
    Test 1: Incident created with an image returns media_items in Review Dispatch list.
    """
    res1 = client.post("/api/incidents", json={
        "client_incident_id": "test-review-img-1",
        "title": "Vehicle Accident near Tiptur",
        "incident_type": "ROAD_ACCIDENT",
        "description": "Vehicle accident near Tiptur.",
        "severity": "P1_CRITICAL",
        "source": "MEDIA",
        "location_name": "Tiptur Sector",
        "latitude": 13.2555,
        "longitude": 76.4777,
    })
    assert res1.status_code == 201
    inc1 = res1.json()
    public_id_1 = inc1["public_incident_id"]

    # Upload media for incident 1
    files = {"file": ("evidence1.jpg", b"fake image content 1", "image/jpeg")}
    media_res = client.post(f"/api/incidents/{public_id_1}/media", files=files)
    assert media_res.status_code == 201
    media_data = media_res.json()
    assert media_data["object_key"].startswith("/uploads/")

    # Fetch Review Dispatch list
    dispatch_res = client.get("/api/incidents")
    assert dispatch_res.status_code == 200
    incidents_list = dispatch_res.json()
    
    target1 = next((i for i in incidents_list if i["public_incident_id"] == public_id_1), None)
    assert target1 is not None
    assert len(target1["media_items"]) == 1
    assert target1["media_items"][0]["original_filename"] == "evidence1.jpg"

def test_incident_without_image_does_not_receive_other_image(db: Session):
    """
    Test 2: Report #2 without image does not receive Report #1's image.
    """
    # Create Report 2 with no media
    res2 = client.post("/api/incidents", json={
        "client_incident_id": "test-review-noimg-2",
        "title": "Medical Emergency near Arsikere",
        "incident_type": "MEDICAL",
        "description": "Medical emergency near Arsikere.",
        "severity": "P2_HIGH",
        "source": "SOS",
        "location_name": "Arsikere Sector",
        "latitude": 13.1500,
        "longitude": 76.2500,
    })
    assert res2.status_code == 201
    inc2 = res2.json()
    public_id_2 = inc2["public_incident_id"]

    dispatch_res = client.get("/api/incidents")
    assert dispatch_res.status_code == 200
    incidents_list = dispatch_res.json()

    target2 = next((i for i in incidents_list if i["public_incident_id"] == public_id_2), None)
    assert target2 is not None
    assert len(target2["media_items"]) == 0

def test_multiple_incidents_segregated_distinct_records(db: Session):
    """
    Test 3 & 4: Multiple incidents return as distinct, segregated records.
    """
    res3 = client.post("/api/incidents", json={
        "client_incident_id": "test-review-report-3",
        "title": "Fire Emergency near Hiriyur",
        "incident_type": "FIRE",
        "description": "Building fire reported near Hiriyur.",
        "severity": "P1_CRITICAL",
        "source": "VOICE",
        "location_name": "Hiriyur Sector",
        "latitude": 13.9454,
        "longitude": 76.6186,
    })
    assert res3.status_code == 201
    inc3 = res3.json()

    dispatch_res = client.get("/api/incidents")
    assert dispatch_res.status_code == 200
    incidents_list = dispatch_res.json()

    public_ids = [i["public_incident_id"] for i in incidents_list]
    # Check that all created public_ids exist and are unique
    assert len(public_ids) == len(set(public_ids))
    assert inc3["public_incident_id"] in public_ids

def test_duplicate_submission_idempotency(db: Session):
    """
    Test 7: Duplicate submission with same client_incident_id returns existing record without duplicating.
    """
    payload = {
        "client_incident_id": "unique-client-id-xyz",
        "title": "Duplicate Check Report",
        "incident_type": "OTHER",
        "description": "Checking idempotency",
        "severity": "P2_HIGH",
        "source": "SOS",
        "location_name": "Demo Sector",
        "latitude": 13.2555,
        "longitude": 76.4777,
    }

    res1 = client.post("/api/incidents", json=payload)
    assert res1.status_code == 201
    inc1 = res1.json()

    # Retry submission with same client_incident_id
    res2 = client.post("/api/incidents", json=payload)
    assert res2.status_code == 201
    inc2 = res2.json()

    assert inc1["public_incident_id"] == inc2["public_incident_id"]
