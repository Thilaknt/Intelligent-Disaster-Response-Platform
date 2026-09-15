import pytest
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from app.main import app
from app.core.database import SessionLocal
from app.models.user import User, UserRole
from app.models.incident import Incident, IncidentStatus, IncidentType, IncidentSeverity
from app.models.assignment import Assignment, AssignmentStatus
from app.models.responder import Responder
from app.models.agency import Agency
from app.models.shelter import EvacuationShelter, PrePositionedResource
from app.seed import seed_database

client = TestClient(app)

@pytest.fixture(scope="function", autouse=True)
def setup_clean_phase6_database():
    """Ensure clean seeded database before each test run."""
    seed_database(clean_incidents=True)
    yield

def _get_demo_admin():
    db = SessionLocal()
    admin = db.query(User).filter(User.role == UserRole.ADMIN).first()
    db.close()
    return admin

def _get_demo_responders():
    db = SessionLocal()
    responders = db.query(Responder).all()
    db.close()
    return responders

# -----------------------------------------------------------------------------
# 1. OPERATIONAL ANALYTICS TESTS (STEP 19)
# -----------------------------------------------------------------------------

def test_1_analytics_overview_calculated_from_db():
    """GET /api/analytics/overview returns metrics derived strictly from DB state."""
    res = client.get("/api/analytics/overview")
    assert res.status_code == 200
    data = res.json()
    assert "total_incidents" in data
    assert "active_incidents" in data
    assert "resolved_incidents" in data
    assert "incidents_by_severity" in data
    assert "incidents_by_source" in data
    assert "incidents_by_type" in data
    assert "avg_response_time_seconds" in data
    assert "data_source" in data

def test_2_analytics_response_timing_milestones():
    """GET /api/analytics/response returns calculated pipeline timing metrics."""
    res = client.get("/api/analytics/response")
    assert res.status_code == 200
    data = res.json()
    assert "report_to_assignment" in data
    assert "assignment_to_acceptance" in data
    assert "en_route_to_arrived" in data
    assert "responding_to_resolved" in data
    assert "total_assignments_analyzed" in data

def test_3_analytics_agencies_workload():
    """GET /api/analytics/agencies returns agency workload and completion rate %."""
    res = client.get("/api/analytics/agencies")
    assert res.status_code == 200
    data = res.json()
    assert isinstance(data, list)
    if len(data) > 0:
        ag = data[0]
        assert "agency_name" in ag
        assert "incidents_assigned" in ag
        assert "completion_rate_pct" in ag

def test_4_analytics_resources_and_shelters():
    """GET /api/analytics/resources and /shelters return capacity and utilization %."""
    res_res = client.get("/api/analytics/resources")
    assert res_res.status_code == 200
    data_res = res_res.json()
    assert "total_inventory_units" in data_res
    assert "available_units" in data_res
    assert "utilization_percentage" in data_res

    res_sh = client.get("/api/analytics/shelters")
    assert res_sh.status_code == 200
    data_sh = res_sh.json()
    assert "total_capacity" in data_sh
    assert "current_occupancy" in data_sh
    assert "available_capacity" in data_sh
    assert data_sh["available_capacity"] >= 0

def test_5_analytics_relief_recovery_damage_risk():
    """GET /api/analytics/relief, recovery, damage, risk return DB-calculated metrics."""
    res_rel = client.get("/api/analytics/relief")
    assert res_rel.status_code == 200
    assert "distribution_progress_pct" in res_rel.json()

    res_rec = client.get("/api/analytics/recovery")
    assert res_rec.status_code == 200
    assert "overall_recovery_pct" in res_rec.json()

    res_dam = client.get("/api/analytics/damage")
    assert res_dam.status_code == 200
    assert "people_affected" in res_dam.json()

    res_rsk = client.get("/api/analytics/risk")
    assert res_rsk.status_code == 200
    assert "active_risk_zones" in res_rsk.json()
    assert "active_resq_internal_alerts" in res_rsk.json()
    assert "active_external_sachet_alerts" in res_rsk.json()

# -----------------------------------------------------------------------------
# 2. SECURITY & GOVERNANCE HARDENING TESTS (STEP 20)
# -----------------------------------------------------------------------------

def test_6_security_headers_present():
    """Security headers middleware enforces nosniff and frame options."""
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "SAMEORIGIN"
    assert res.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"

def test_7_idor_protection_responder_assignment_isolation():
    """Responder A cannot decline or accept Responder B's assignment (HTTP 403)."""
    db = SessionLocal()
    try:
        agency = db.query(Agency).first()
        assert agency is not None
        
        # Create User for Responder A
        user_a = User(
            email="responder_a@resq.gov.in",
            name="Responder A User",
            role=UserRole.RESPONDER,
            is_active=True
        )
        db.add(user_a)
        db.commit()

        # Create Responder A & B
        r_a = Responder(
            name="Responder Alpha",
            role="COMMANDER",
            phone="+919876543210",
            agency_id=agency.id,
            user_id=user_a.id
        )
        r_b = Responder(
            name="Responder Beta",
            role="RESCUE_WORKER",
            phone="+919876543211",
            agency_id=agency.id
        )
        db.add_all([r_a, r_b])
        db.commit()

        # Create test incident
        inc = Incident(
            description="IDOR Test Emergency",
            incident_type=IncidentType.OTHER,
            severity=IncidentSeverity.P3_MODERATE,
            latitude=13.265,
            longitude=76.476,
            status=IncidentStatus.ASSIGNED
        )
        db.add(inc)
        db.commit()

        # Assign to Responder B
        assignment = Assignment(
            incident_id=inc.id,
            responder_id=r_b.id,
            status=AssignmentStatus.ASSIGNED
        )
        db.add(assignment)
        db.commit()
        asgn_id = assignment.id
        user_a_id = user_a.id
    finally:
        db.close()

    # Responder A attempts to accept Responder B's assignment via PATCH
    res_tamper = client.patch(
        f"/api/assignments/{asgn_id}",
        json={"status": "ACCEPTED"},
        headers={"x-user-id": user_a_id, "x-user-role": "RESPONDER"}
    )
    assert res_tamper.status_code == 403
    assert "forbidden" in res_tamper.json()["detail"].lower() or "not authorized" in res_tamper.json()["detail"].lower()

def test_8_citizen_cannot_access_administrative_endpoints():
    """Citizen role is blocked from risk zones, alerts, damage verification, and relief approval."""
    headers = {"x-user-role": "CITIZEN"}

    risk_zone_payload = {
        "name": "Forbidden Risk Zone",
        "risk_type": "FLOOD",
        "severity": "CRITICAL",
        "latitude": 13.265,
        "longitude": 76.476,
        "radius_km": 2.5
    }
    alert_payload = {
        "title": "Forbidden Alert",
        "message": "Citizen attempt",
        "alert_type": "GENERAL_EMERGENCY",
        "severity": "CRITICAL",
        "target_scope": "GLOBAL"
    }
    recovery_payload = {
        "title": "Forbidden Recovery Task",
        "task_type": "INFRASTRUCTURE_REPAIR"
    }

    assert client.post("/api/risk-zones", json=risk_zone_payload, headers=headers).status_code == 403
    assert client.post("/api/alerts", json=alert_payload, headers=headers).status_code == 403
    assert client.post("/api/damage-assessments/some-id/verify", headers=headers).status_code == 403
    assert client.post("/api/relief/requests/some-id/approve", json={"approved_quantity": 10}, headers=headers).status_code == 403
    assert client.post("/api/recovery/tasks", json=recovery_payload, headers=headers).status_code == 403

def test_9_safe_error_responses_no_stack_traces():
    """Invalid payload returns structured 422/400 JSON error without raw traceback leak."""
    res = client.post("/api/incidents", json={"invalid_field": True})
    assert res.status_code in [400, 422]
    data = res.json()
    assert "detail" in data
    assert "Traceback" not in str(data)

# -----------------------------------------------------------------------------
# 3. RESILIENCE, OFFLINE & FAILURE HANDLING TESTS (STEP 21)
# -----------------------------------------------------------------------------

def test_10_system_health_endpoint_granularity():
    """GET /api/health and /api/monitoring/health return granular component health dict."""
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert "status" in data
    assert "components" in data
    assert data["components"]["application"] == "HEALTHY"
    assert data["components"]["database"] == "HEALTHY"

    res_mon = client.get("/api/monitoring/health")
    assert res_mon.status_code == 200

def test_11_gemini_failure_does_not_block_incident_creation():
    """When Gemini throws an exception or fails, incident creation still succeeds (201)."""
    with patch("app.services.ai.gemini_service.gemini_service.generate_incident_analysis", side_effect=Exception("Gemini API Timeout")):
        res = client.post("/api/incidents", json={
            "description": "Fire outbreak at Tiptur Market",
            "type": "FIRE",
            "latitude": 13.265,
            "longitude": 76.476,
            "client_incident_id": "OFFLINE-SYNC-99120"
        })
        assert res.status_code in [200, 201]
        data = res.json()
        assert "id" in data
        assert data["description"] == "Fire outbreak at Tiptur Market"

def test_12_weather_failure_degrades_health_but_keeps_platform_alive():
    """When Open-Meteo weather service fails, health marks weather as DEGRADED but core platform stays healthy."""
    with patch("app.services.health_service.fetch_current_weather", side_effect=Exception("Network Timeout")):
        res = client.get("/api/health")
        assert res.status_code == 200
        data = res.json()
        assert data["components"]["weather"] == "DEGRADED"
        assert data["components"]["database"] == "HEALTHY"
        assert data["status"] in ["DEGRADED", "HEALTHY"]

def test_13_sachet_failure_degrades_health_but_keeps_platform_alive():
    """When SACHET CAP feed is unavailable, health marks sachet as DEGRADED, platform remains healthy."""
    with patch("app.services.health_service.fetch_external_sachet_alerts", side_effect=Exception("Feed Offline")):
        res = client.get("/api/health")
        assert res.status_code == 200
        data = res.json()
        assert data["components"]["sachet"] == "DEGRADED"
        assert data["components"]["database"] == "HEALTHY"
        assert data["status"] in ["DEGRADED", "HEALTHY"]

def test_14_offline_idempotent_incident_sync_prevents_duplicates():
    """Submitting emergency report twice with same client_incident_id returns canonical record without duplicate."""
    client_id = "OFFLINE-UUID-550112"
    payload = {
        "description": "Water logging near Railway Crossing",
        "type": "FLOOD",
        "latitude": 13.265,
        "longitude": 76.476,
        "client_incident_id": client_id
    }

    # First submission
    res1 = client.post("/api/incidents", json=payload)
    assert res1.status_code in [200, 201]
    id1 = res1.json()["id"]

    # Duplicate resubmission after connection restoration
    res2 = client.post("/api/incidents", json=payload)
    assert res2.status_code in [200, 201]
    id2 = res2.json()["id"]

    assert id1 == id2, "Idempotent submission must return canonical incident ID"

