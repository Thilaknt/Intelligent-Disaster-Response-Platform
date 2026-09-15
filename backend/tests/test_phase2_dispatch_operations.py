import pytest
from datetime import datetime
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.core.database import SessionLocal
from app.models.incident import Incident, IncidentType, IncidentSeverity, IncidentStatus, IncidentSource
from app.models.agency import Agency
from app.models.responder import Responder, ResponderAvailability
from app.models.assignment import Assignment, AssignmentStatus
from app.models.notification import Notification, NotificationType, NotificationChannel, NotificationDeliveryStatus
from app.models.audit_log import AuditLog
from app.models.incident_outcome import IncidentOutcome
from app.models.user import User, UserRole
from app.seed import seed_database

client = TestClient(app)

@pytest.fixture(scope="function", autouse=True)
def setup_clean_phase2_database():
    """Ensure clean seeded database with 0 incidents and fresh demo responders before each test."""
    seed_database(clean_incidents=True)
    yield

def _get_demo_fixtures():
    db = SessionLocal()
    admin = db.query(User).filter(User.role == UserRole.ADMIN).first()
    responders = db.query(Responder).all()
    resp1 = responders[0]
    resp2 = responders[1] if len(responders) > 1 else responders[0]
    agency = db.query(Agency).first()
    db.close()
    return admin, resp1, resp2, agency

def _run_full_dispatch_lifecycle(admin, resp1, agency):
    inc_res = client.post("/api/incidents", json={
        "title": "Full Lifecycle Test Incident",
        "description": "Emergency dispatch test",
        "severity": "P1_CRITICAL",
        "incident_type": "ROAD_ACCIDENT",
        "source": "TEXT"
    })
    inc_id = inc_res.json()["id"]

    assign_res = client.post("/api/assignments", json={
        "incident_id": inc_id,
        "responder_id": str(resp1.id),
        "agency_id": str(agency.id)
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assign_id = assign_res.json()["id"]

    client.patch(f"/api/assignments/{assign_id}", json={"status": "ACCEPTED"}, headers={"x-user-id": str(resp1.user_id), "x-user-role": "RESPONDER"})
    client.patch(f"/api/assignments/{assign_id}", json={"status": "EN_ROUTE"}, headers={"x-user-id": str(resp1.user_id), "x-user-role": "RESPONDER"})
    client.patch(f"/api/assignments/{assign_id}", json={"status": "ARRIVED"}, headers={"x-user-id": str(resp1.user_id), "x-user-role": "RESPONDER"})
    client.patch(f"/api/assignments/{assign_id}", json={"status": "RESPONDING"}, headers={"x-user-id": str(resp1.user_id), "x-user-role": "RESPONDER"})

    client.post(f"/api/incidents/{inc_id}/outcome", json={
        "resolution_summary": "Extricated victims safely.",
        "people_rescued": 2
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})

    return inc_id, assign_id

def test_1_and_2_admin_assigns_eligible_responder_and_incident_status():
    """
    Test 1: Admin assigns eligible nearby responder -> assignment created (status=ASSIGNED).
    Test 2: Incident status transitions to ASSIGNED.
    """
    admin, resp1, _, agency = _get_demo_fixtures()

    # Create incident
    inc_res = client.post("/api/incidents", json={
        "title": "Severe Traffic Collision with Trapped Citizens",
        "description": "Two vehicles involved, immediate rescue required",
        "severity": "P1_CRITICAL",
        "incident_type": "ROAD_ACCIDENT",
        "location_name": "Tiptur Town Square, Karnataka",
        "latitude": 13.2625,
        "longitude": 76.4788,
        "source": "TEXT"
    })
    assert inc_res.status_code == 201, f"Failed: {inc_res.text}"
    inc_data = inc_res.json()
    inc_id = inc_data["id"]
    assert inc_data["status"] == "AWAITING_RESPONSE"

    # Admin assigns responder
    assign_res = client.post("/api/assignments", json={
        "incident_id": inc_id,
        "responder_id": str(resp1.id),
        "agency_id": str(agency.id),
        "notes": "Immediate deployment ordered by Dispatch Admin",
        "distance_km": 1.8
    }, headers={
        "x-user-id": str(admin.id),
        "x-user-role": "ADMIN"
    })
    assert assign_res.status_code == 201, f"Failed: {assign_res.text}"
    assign_data = assign_res.json()
    assert assign_data["status"] == "ASSIGNED"
    assert assign_data["responder_id"] == str(resp1.id)
    assert assign_data["incident_id"] == inc_id

    # Verify incident status is now ASSIGNED
    check_inc = client.get(f"/api/incidents/{inc_id}")
    assert check_inc.status_code == 200
    assert check_inc.json()["status"] == "ASSIGNED"

def test_3_unauthorized_user_cannot_create_assignment():
    """
    Test 3: Non-admin / unauthorized assignment creation fails with HTTP 403.
    """
    admin, resp1, _, agency = _get_demo_fixtures()

    inc_res = client.post("/api/incidents", json={
        "title": "Minor Electrical Fire",
        "description": "Sparks from transformer",
        "severity": "P2_HIGH",
        "incident_type": "FIRE",
        "latitude": 13.2630,
        "longitude": 76.4790,
        "source": "TEXT"
    })
    assert inc_res.status_code == 201
    inc_id = inc_res.json()["id"]

    # Citizen or unauthenticated user attempts assignment
    unauth_res = client.post("/api/assignments", json={
        "incident_id": inc_id,
        "responder_id": str(resp1.id),
        "notes": "Unauthorized attempt"
    }, headers={
        "x-user-role": "CITIZEN"
    })
    assert unauth_res.status_code == 403
    assert "administrative dispatchers" in unauth_res.json()["detail"].lower()

def test_4_and_5_responder_notification_created_and_sms_queued():
    """
    Test 4: Responder notification created with type INCIDENT_ASSIGNED.
    Test 5: Notification records SMS as queued/demo-sent to responder phone.
    """
    admin, resp1, _, agency = _get_demo_fixtures()

    inc_res = client.post("/api/incidents", json={
        "title": "Flash Flood Entrapment",
        "description": "Water rising rapidly",
        "severity": "P1_CRITICAL",
        "incident_type": "FLOOD",
        "latitude": 13.2640,
        "longitude": 76.4800,
        "source": "TEXT"
    })
    assert inc_res.status_code == 201
    inc_id = inc_res.json()["id"]

    assign_res = client.post("/api/assignments", json={
        "incident_id": inc_id,
        "responder_id": str(resp1.id),
        "notes": "Urgent evacuation team required"
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assert assign_res.status_code == 201

    # Check notification in DB
    db = SessionLocal()
    in_app = db.query(Notification).filter(
        Notification.recipient_user_id == resp1.user_id,
        Notification.notification_type == NotificationType.INCIDENT_ASSIGNED,
        Notification.channel == NotificationChannel.IN_APP
    ).order_by(Notification.created_at.desc()).first()

    assert in_app is not None, "In-app notification for responder was not found"

    sms_notif = db.query(Notification).filter(
        Notification.recipient_user_id == resp1.user_id,
        Notification.channel == NotificationChannel.SMS
    ).order_by(Notification.created_at.desc()).first()

    assert sms_notif is not None, "SMS Notification for responder was not found"
    assert sms_notif.phone_number == resp1.phone
    assert sms_notif.delivery_status in [NotificationDeliveryStatus.DELIVERED, NotificationDeliveryStatus.DEMO_QUEUED]
    db.close()

def test_6_and_7_responder_accepts_own_assignment_and_incident_accepted():
    """
    Test 6: Responder accepts own assignment -> status transitions to ACCEPTED.
    Test 7: Incident status transitions to ACCEPTED.
    """
    admin, resp1, _, _ = _get_demo_fixtures()

    inc_res = client.post("/api/incidents", json={
        "title": "Gas Leak at Industrial Depot",
        "description": "Strong odor detected",
        "severity": "P2_HIGH",
        "incident_type": "OTHER",
        "source": "TEXT"
    })
    assert inc_res.status_code == 201
    inc_id = inc_res.json()["id"]

    assign_res = client.post("/api/assignments", json={
        "incident_id": inc_id,
        "responder_id": str(resp1.id),
        "notes": "Hazmat team dispatched"
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assign_id = assign_res.json()["id"]

    # Responder 1 accepts their own assignment
    patch_res = client.patch(
        f"/api/assignments/{assign_id}",
        json={"status": "ACCEPTED", "notes": "Responding immediately"},
        headers={"x-user-id": str(resp1.user_id), "x-user-role": "RESPONDER"}
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "ACCEPTED"

    # Verify incident status is ACCEPTED
    inc_check = client.get(f"/api/incidents/{inc_id}")
    assert inc_check.json()["status"] == "ACCEPTED"

def test_8_different_responder_cannot_tamper_with_assignment():
    """
    Test 8: Different responder attempting to accept/decline returns HTTP 403.
    """
    admin, resp1, resp2, _ = _get_demo_fixtures()
    assert str(resp1.id) != str(resp2.id), "Need 2 distinct demo responders"

    inc_res = client.post("/api/incidents", json={
        "title": "Medical Cardiac Emergency",
        "description": "Patient unresponsive",
        "severity": "P1_CRITICAL",
        "incident_type": "MEDICAL",
        "source": "TEXT"
    })
    assert inc_res.status_code == 201
    inc_id = inc_res.json()["id"]

    # Assigned to resp1
    assign_res = client.post("/api/assignments", json={
        "incident_id": inc_id,
        "responder_id": str(resp1.id)
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assert assign_res.status_code == 201
    assign_id = assign_res.json()["id"]

    # Resp 2 tries to accept resp 1's assignment
    tamper_res = client.patch(
        f"/api/assignments/{assign_id}",
        json={"status": "ACCEPTED"},
        headers={"x-user-id": str(resp2.user_id), "x-user-role": "RESPONDER"}
    )
    assert tamper_res.status_code == 403
    assert "modify an assignment dispatched to another responder" in tamper_res.json()["detail"].lower()

def test_9_and_10_responder_declines_with_reason_and_incident_reverts():
    """
    Test 9: Responder declines own assignment with reason -> status transitions to DECLINED.
    Test 10: Incident status reverts back to AWAITING_RESPONSE on decline.
    """
    admin, resp1, _, _ = _get_demo_fixtures()

    inc_res = client.post("/api/incidents", json={
        "title": "Wildfire Approaching Outskirts",
        "description": "Smoke visible near highway",
        "severity": "P1_CRITICAL",
        "incident_type": "FIRE",
        "source": "TEXT"
    })
    assert inc_res.status_code == 201
    inc_id = inc_res.json()["id"]

    assign_res = client.post("/api/assignments", json={
        "incident_id": inc_id,
        "responder_id": str(resp1.id)
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assert assign_res.status_code == 201
    assign_id = assign_res.json()["id"]

    # Resp 1 declines with reason
    decline_res = client.patch(
        f"/api/assignments/{assign_id}",
        json={
            "status": "DECLINED",
            "decline_reason": "Equipment failure on vehicle unit 4"
        },
        headers={"x-user-id": str(resp1.user_id), "x-user-role": "RESPONDER"}
    )
    assert decline_res.status_code == 200
    decline_data = decline_res.json()
    assert decline_data["status"] == "DECLINED"
    assert decline_data["decline_reason"] == "Equipment failure on vehicle unit 4"
    assert decline_data["declined_at"] is not None

    # Verify incident reverts to AWAITING_RESPONSE
    inc_check = client.get(f"/api/incidents/{inc_id}")
    assert inc_check.json()["status"] == "AWAITING_RESPONSE"

    # Verify responder availability restored to AVAILABLE
    db = SessionLocal()
    r = db.query(Responder).filter(Responder.id == resp1.id).first()
    assert r.availability_status == ResponderAvailability.AVAILABLE
    db.close()

def test_11_12_13_14_lifecycle_en_route_arrived_responding_resolved():
    """
    Test 11: Assignment updates to EN_ROUTE -> incident updates to EN_ROUTE.
    Test 12: Assignment updates to ARRIVED -> incident updates to ARRIVED.
    Test 13: Assignment updates to RESPONDING -> incident updates to RESPONDING.
    Test 14: Assignment updates to RESOLVED / outcome recorded -> incident becomes RESOLVED.
    """
    admin, resp1, _, agency = _get_demo_fixtures()

    inc_res = client.post("/api/incidents", json={
        "title": "Multi-Vehicle Pileup",
        "description": "Highway collision rescue required",
        "severity": "P1_CRITICAL",
        "incident_type": "ROAD_ACCIDENT",
        "source": "TEXT"
    })
    assert inc_res.status_code == 201
    inc_id = inc_res.json()["id"]

    assign_res = client.post("/api/assignments", json={
        "incident_id": inc_id,
        "responder_id": str(resp1.id)
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assert assign_res.status_code == 201
    assign_id = assign_res.json()["id"]

    # 1. Accept
    client.patch(
        f"/api/assignments/{assign_id}",
        json={"status": "ACCEPTED"},
        headers={"x-user-id": str(resp1.user_id), "x-user-role": "RESPONDER"}
    )

    # 2. EN_ROUTE
    en_route_res = client.patch(
        f"/api/assignments/{assign_id}",
        json={"status": "EN_ROUTE"},
        headers={"x-user-id": str(resp1.user_id), "x-user-role": "RESPONDER"}
    )
    assert en_route_res.status_code == 200
    assert en_route_res.json()["status"] == "EN_ROUTE"
    assert en_route_res.json()["en_route_at"] is not None
    assert client.get(f"/api/incidents/{inc_id}").json()["status"] == "EN_ROUTE"

    # 3. ARRIVED
    arrived_res = client.patch(
        f"/api/assignments/{assign_id}",
        json={"status": "ARRIVED"},
        headers={"x-user-id": str(resp1.user_id), "x-user-role": "RESPONDER"}
    )
    assert arrived_res.status_code == 200
    assert arrived_res.json()["status"] == "ARRIVED"
    assert arrived_res.json()["arrived_at"] is not None
    assert client.get(f"/api/incidents/{inc_id}").json()["status"] == "ARRIVED"

    # 4. RESPONDING
    resp_res = client.patch(
        f"/api/assignments/{assign_id}",
        json={"status": "RESPONDING"},
        headers={"x-user-id": str(resp1.user_id), "x-user-role": "RESPONDER"}
    )
    assert resp_res.status_code == 200
    assert resp_res.json()["status"] == "RESPONDING"
    assert resp_res.json()["responding_at"] is not None
    assert client.get(f"/api/incidents/{inc_id}").json()["status"] == "RESPONDING"

    # 5. RESOLVE with IncidentOutcome
    outcome_res = client.post(
        f"/api/incidents/{inc_id}/outcome",
        json={
            "resolution_summary": "All 4 trapped victims successfully extricated and stabilized. Scene secured.",
            "people_rescued": 4,
            "people_evacuated": 2,
            "people_injured": 1,
            "people_transported": 1,
            "fatalities": 0
        },
        headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"}
    )
    assert outcome_res.status_code == 201
    outcome_data = outcome_res.json()
    assert outcome_data["people_rescued"] == 4

    # Verify incident is RESOLVED
    inc_resolved = client.get(f"/api/incidents/{inc_id}").json()
    assert inc_resolved["status"] == "RESOLVED"

    # Verify assignment is RESOLVED and has completed_at
    assign_resolved = client.get(f"/api/assignments/{assign_id}").json()
    assert assign_resolved["status"] == "RESOLVED"
    assert assign_resolved["completed_at"] is not None

    # Verify responder is now AVAILABLE again
    db = SessionLocal()
    r = db.query(Responder).filter(Responder.id == resp1.id).first()
    assert r.availability_status == ResponderAvailability.AVAILABLE
    db.close()

def test_15_invalid_status_transition_rejected_400():
    """
    Test 15: Invalid status transitions rejected with HTTP 400 (e.g. ASSIGNED -> RESOLVED directly).
    """
    admin, resp1, _, _ = _get_demo_fixtures()

    inc_res = client.post("/api/incidents", json={
        "title": "Transition Test",
        "description": "Validation test",
        "severity": "P3_MODERATE",
        "incident_type": "OTHER",
        "source": "TEXT"
    })
    assert inc_res.status_code == 201
    inc_id = inc_res.json()["id"]

    assign_res = client.post("/api/assignments", json={
        "incident_id": inc_id,
        "responder_id": str(resp1.id)
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assert assign_res.status_code == 201
    assign_id = assign_res.json()["id"]

    # Invalid direct jump ASSIGNED -> RESOLVED
    bad_res = client.patch(
        f"/api/assignments/{assign_id}",
        json={"status": "RESOLVED"},
        headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"}
    )
    assert bad_res.status_code == 400
    assert "Invalid status transition" in bad_res.json()["detail"]

def test_16_duplicate_assignment_prevented_409():
    """
    Test 16: Duplicate assignment creation on the same active incident returns HTTP 409 Conflict.
    """
    admin, resp1, resp2, _ = _get_demo_fixtures()

    inc_res = client.post("/api/incidents", json={
        "title": "Conflict Test",
        "description": "Validation test",
        "severity": "P2_HIGH",
        "incident_type": "OTHER",
        "source": "TEXT"
    })
    assert inc_res.status_code == 201
    inc_id = inc_res.json()["id"]

    # First assignment
    assign_1 = client.post("/api/assignments", json={
        "incident_id": inc_id,
        "responder_id": str(resp1.id)
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assert assign_1.status_code == 201

    # Second assignment while first is still active
    assign_2 = client.post("/api/assignments", json={
        "incident_id": inc_id,
        "responder_id": str(resp2.id)
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assert assign_2.status_code == 409
    assert "active assignment already exists" in assign_2.json()["detail"].lower()

def test_17_duplicate_status_transition_is_idempotent():
    """
    Test 17: Setting the same status twice is idempotent (returns 200 with current state).
    """
    admin, resp1, _, _ = _get_demo_fixtures()

    inc_res = client.post("/api/incidents", json={
        "title": "Idempotent Transition Test",
        "description": "Validation test",
        "severity": "P2_HIGH",
        "incident_type": "OTHER",
        "source": "TEXT"
    })
    assert inc_res.status_code == 201
    inc_id = inc_res.json()["id"]

    assign_res = client.post("/api/assignments", json={
        "incident_id": inc_id,
        "responder_id": str(resp1.id)
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assert assign_res.status_code == 201
    assign_id = assign_res.json()["id"]

    # First accept
    r1 = client.patch(
        f"/api/assignments/{assign_id}",
        json={"status": "ACCEPTED"},
        headers={"x-user-id": str(resp1.user_id), "x-user-role": "RESPONDER"}
    )
    assert r1.status_code == 200
    assert r1.json()["status"] == "ACCEPTED"

    # Second accept (same status) -> idempotent success
    r2 = client.patch(
        f"/api/assignments/{assign_id}",
        json={"status": "ACCEPTED"},
        headers={"x-user-id": str(resp1.user_id), "x-user-role": "RESPONDER"}
    )
    assert r2.status_code == 200
    assert r2.json()["status"] == "ACCEPTED"

def test_18_19_20_21_audit_log_records_full_lifecycle():
    """
    Test 18: Audit log records ADMIN_ASSIGNED_RESPONDER.
    Test 19: Audit log records RESPONDER_ACCEPTED and RESPONDER_DECLINED.
    Test 20: Audit log records RESPONDER_EN_ROUTE and RESPONDER_ARRIVED.
    Test 21: Audit log records RESPONSE_STARTED and INCIDENT_RESOLVED.
    """
    admin, resp1, _, agency = _get_demo_fixtures()

    # Perform decline action
    inc_res = client.post("/api/incidents", json={"title": "Decline Audit Test", "description": "test", "severity": "P2_HIGH", "incident_type": "OTHER", "source": "TEXT"})
    inc_id1 = inc_res.json()["id"]
    a1 = client.post("/api/assignments", json={"incident_id": inc_id1, "responder_id": str(resp1.id)}, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"}).json()["id"]
    client.patch(f"/api/assignments/{a1}", json={"status": "DECLINED", "decline_reason": "Busy"}, headers={"x-user-id": str(resp1.user_id), "x-user-role": "RESPONDER"})

    # Perform full lifecycle
    _run_full_dispatch_lifecycle(admin, resp1, agency)

    db = SessionLocal()
    actions = [a.action for a in db.query(AuditLog).all()]
    db.close()

    assert "ADMIN_ASSIGNED_RESPONDER" in actions
    assert "RESPONDER_ACCEPTED" in actions
    assert "RESPONDER_DECLINED" in actions
    assert "RESPONDER_EN_ROUTE" in actions
    assert "RESPONDER_ARRIVED" in actions
    assert "RESPONSE_STARTED" in actions
    assert "INCIDENT_RESOLVED" in actions

def test_22_websocket_broadcast_events():
    """
    Test 22: Verify WebSocket channel endpoint accepts connection and handles messages cleanly.
    """
    with client.websocket_connect("/api/ws") as ws:
        init_data = ws.receive_json()
        assert init_data.get("event") == "connection.established"

        ws.send_text("ping")
        data = ws.receive_text()
        assert data == "pong"

def test_23_database_persistence_of_operational_timestamps():
    """
    Test 23: Timestamps (en_route_at, arrived_at, responding_at, completed_at, declined_at) exist and are persisted.
    """
    admin, resp1, _, agency = _get_demo_fixtures()

    # Decline path
    inc_res = client.post("/api/incidents", json={"title": "Timestamp Decline Test", "description": "test", "severity": "P2_HIGH", "incident_type": "OTHER", "source": "TEXT"})
    inc_id1 = inc_res.json()["id"]
    a1 = client.post("/api/assignments", json={"incident_id": inc_id1, "responder_id": str(resp1.id)}, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"}).json()["id"]
    client.patch(f"/api/assignments/{a1}", json={"status": "DECLINED", "decline_reason": "Vehicle issue"}, headers={"x-user-id": str(resp1.user_id), "x-user-role": "RESPONDER"})

    # Resolved path
    _, resolved_assign_id = _run_full_dispatch_lifecycle(admin, resp1, agency)

    db = SessionLocal()
    resolved_assignment = db.query(Assignment).filter(Assignment.id == resolved_assign_id).first()
    declined_assignment = db.query(Assignment).filter(Assignment.id == a1).first()

    assert resolved_assignment is not None
    assert resolved_assignment.en_route_at is not None
    assert resolved_assignment.arrived_at is not None
    assert resolved_assignment.responding_at is not None
    assert resolved_assignment.completed_at is not None

    assert declined_assignment is not None
    assert declined_assignment.declined_at is not None
    assert declined_assignment.decline_reason is not None
    db.close()

def test_24_rest_reconciliation_returns_accurate_operational_state():
    """
    Test 24: REST reconciliation: GET /api/assignments/{id} and GET /api/incidents/{id}
    return synchronized, accurate metadata.
    """
    admin, resp1, _, agency = _get_demo_fixtures()
    inc_id, assign_id = _run_full_dispatch_lifecycle(admin, resp1, agency)

    assign_res = client.get(f"/api/assignments/{assign_id}")
    assert assign_res.status_code == 200
    data = assign_res.json()
    assert data["status"] == "RESOLVED"
    assert data["responder_name"] is not None

    inc_res = client.get(f"/api/incidents/{inc_id}")
    assert inc_res.status_code == 200
    assert inc_res.json()["status"] == "RESOLVED"

def test_25_citizen_privacy_protection():
    """
    Test 25: Public incident view (GET /api/incidents/{id}) does NOT expose
    responder phone number, home base, or internal responder credentials.
    """
    admin, resp1, _, agency = _get_demo_fixtures()
    inc_id, assign_id = _run_full_dispatch_lifecycle(admin, resp1, agency)

    inc_res = client.get(f"/api/incidents/{inc_id}")
    assert inc_res.status_code == 200
    data = inc_res.json()

    # Verify no private responder data is in incident public schema
    assert "responder_phone" not in data
    assert "phone" not in data
    assert "telemetry" not in data
    assert "password_hash" not in str(data)
