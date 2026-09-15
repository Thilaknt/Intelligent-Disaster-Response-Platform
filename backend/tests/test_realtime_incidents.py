import uuid
import pytest
from app.models.user import User, UserRole

def test_incident_identity_anonymous(client, db):
    payload = {
        "title": "Unauthenticated Flood Report",
        "incident_type": "FLOOD",
        "description": "Rising water on bypass road",
        "severity": "P2_HIGH",
        "source": "SOS",
        "location_name": "Tiptur Bypass",
        "latitude": 13.2625,
        "longitude": 76.4788,
        # No reported_by_user_id
    }
    response = client.post("/api/incidents", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["reported_by_user_id"] is None
    assert data["reporter_name"] == "Anonymous Citizen"

    # Verify directly via GET
    get_res = client.get(f"/api/incidents/{data['public_incident_id']}")
    assert get_res.status_code == 200
    assert get_res.json()["reporter_name"] == "Anonymous Citizen"
    assert get_res.json()["reported_by_user_id"] is None

def test_incident_identity_authenticated_user(client, db):
    # 1. Create a real user in DB
    unique_email = f"rajesh.{uuid.uuid4().hex[:6]}@example.org"
    user = User(
        email=unique_email,
        name="Rajesh Kumar",
        role=UserRole.CITIZEN,
        phone="+91 98765 43210"
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # 2. Create incident with reported_by_user_id
    payload = {
        "title": "Industrial Sparking Hazard",
        "incident_type": "FIRE",
        "description": "Transformer unit sparking near storage shed",
        "severity": "P1_CRITICAL",
        "source": "TEXT",
        "location_name": "APMC Yard Road",
        "latitude": 13.2550,
        "longitude": 76.4800,
        "reported_by_user_id": user.id
    }
    response = client.post("/api/incidents", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["reported_by_user_id"] == user.id
    assert data["reporter_name"] == "Rajesh Kumar"

    # Verify GET retrieves the authentic user name
    get_res = client.get(f"/api/incidents/{data['public_incident_id']}")
    assert get_res.status_code == 200
    assert get_res.json()["reporter_name"] == "Rajesh Kumar"
    assert get_res.json()["reported_by_user_id"] == user.id

def test_incident_status_update(client, db):
    # Create initial incident
    payload = {
        "title": "Road Obstruction Report",
        "incident_type": "OTHER",
        "description": "Fallen tree blocking lane",
        "severity": "P3_MODERATE",
        "source": "SOS",
        "location_name": "Station Road",
        "latitude": 13.2600,
        "longitude": 76.4750,
    }
    create_res = client.post("/api/incidents", json=payload)
    assert create_res.status_code == 201
    pub_id = create_res.json()["public_incident_id"]
    assert create_res.json()["status"] == "AWAITING_RESPONSE"

    # Update status to RESPONDING
    patch_res = client.patch(f"/api/incidents/{pub_id}", json={"status": "RESPONDING"})
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "RESPONDING"

    # Verify retrieval reflects new status
    get_res = client.get(f"/api/incidents/{pub_id}")
    assert get_res.status_code == 200
    assert get_res.json()["status"] == "RESPONDING"

def test_websocket_connection_and_ping(client):
    with client.websocket_connect("/api/ws") as websocket:
        init_data = websocket.receive_json()
        assert init_data["event"] == "connection.established"

        # Test ping/pong
        websocket.send_text("ping")
        pong = websocket.receive_text()
        assert pong == "pong"

def test_websocket_broadcast_on_incident_lifecycle(client):
    with client.websocket_connect("/api/ws") as ws:
        _ = ws.receive_json() # Handshake

        # Create incident
        payload = {
            "title": "Realtime Broadcast Verification",
            "incident_type": "FIRE",
            "description": "Testing live broadcast event",
            "severity": "P1_CRITICAL",
            "source": "SOS",
            "location_name": "Control Center Sector",
            "latitude": 13.2625,
            "longitude": 76.4788,
        }
        res = client.post("/api/incidents", json=payload)
        assert res.status_code == 201
        created_data = res.json()

        # Check WebSocket received incident.created
        event_data = ws.receive_json()
        assert event_data["event"] == "incident.created"
        assert event_data["incident"]["public_incident_id"] == created_data["public_incident_id"]
        assert event_data["incident"]["reporter_name"] == "Anonymous Citizen"

        # Update status
        patch_res = client.patch(f"/api/incidents/{created_data['public_incident_id']}", json={"status": "RESPONDING"})
        assert patch_res.status_code == 200

        # Check WebSocket received incident.status_changed
        status_event = ws.receive_json()
        assert status_event["event"] == "incident.status_changed"
        assert status_event["incident"]["public_incident_id"] == created_data["public_incident_id"]
        assert status_event["incident"]["status"] == "RESPONDING"

