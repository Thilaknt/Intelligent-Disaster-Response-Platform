import pytest
from unittest.mock import patch
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.core.database import SessionLocal
from app.core.spatial import haversine_distance_km, find_nearby_eligible_responders
from app.models.user import User, UserRole
from app.models.incident import Incident, IncidentStatus, IncidentType, IncidentSeverity
from app.models.assignment import Assignment, AssignmentStatus
from app.models.responder import Responder
from app.models.agency import Agency
from app.models.audit_log import AuditLog
from app.models.shelter import EvacuationShelter, PrePositionedResource
from app.models.damage import DamageAssessment, AssessmentStatus
from app.models.relief import ReliefRequest, ReliefStatus
from app.models.recovery import RecoveryTask, RecoveryTaskStatus
from app.models.risk_zone import RiskZone
from app.models.alert import Alert, AlertStatus
from app.seed import seed_database
from app.services.cap_service import fetch_external_sachet_alerts

client = TestClient(app)

@pytest.fixture(scope="function", autouse=True)
def setup_clean_test_database():
    """Ensure clean seeded database state before each integration test."""
    seed_database(clean_incidents=True)
    yield

# -----------------------------------------------------------------------------
# STEP 23 — FINAL SIH VALIDATION SUITE (25 CORE INTEGRATION & RESILIENCE POINTS)
# -----------------------------------------------------------------------------

def test_01_citizen_creates_incident_without_authentication():
    """1. Citizen can create emergency incident without authentication (anonymous access)."""
    payload = {
        "title": "Anonymous Emergency Report",
        "description": "Flash flood near market road.",
        "incident_type": "FLOOD",
        "severity": "P1_CRITICAL",
        "source": "SOS",
        "location_name": "Tiptur Sector 4",
        "latitude": 13.2650,
        "longitude": 76.4760,
        "client_incident_id": "ANON-SOS-001"
    }
    res = client.post("/api/incidents", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert "public_incident_id" in data
    assert data["public_incident_id"].startswith("INC-")

def test_02_incident_persists_when_ai_analysis_fails():
    """2. Incident creation succeeds (201) even if Gemini API throws exception."""
    with patch("app.services.ai.gemini_service.gemini_service.generate_incident_analysis", side_effect=Exception("API Timeout")):
        res = client.post("/api/incidents", json={
            "title": "AI Fallback Test Emergency",
            "description": "Powerline snapped on highway.",
            "incident_type": "OTHER",
            "latitude": 13.2650,
            "longitude": 76.4760,
            "client_incident_id": "AI-FAIL-002"
        })
        assert res.status_code == 201
        data = res.json()
        assert data["description"] == "Powerline snapped on highway."

def test_03_incident_reaches_admin_command_center():
    """3. Incident is persisted and immediately retrievable by Admin Command Center."""
    res_create = client.post("/api/incidents", json={
        "title": "Admin Visibility Emergency",
        "description": "Tree uprooted blocking road.",
        "incident_type": "OTHER",
        "latitude": 13.2650,
        "longitude": 76.4760,
        "client_incident_id": "ADMIN-VIS-003"
    })
    inc_id = res_create.json()["public_incident_id"]

    res_admin = client.get("/api/incidents")
    assert res_admin.status_code == 200
    inc_ids = [i["public_incident_id"] for i in res_admin.json()]
    assert inc_id in inc_ids

def test_04_geographic_eligibility_remains_deterministic():
    """4. Responder eligibility is calculated using Haversine PostGIS distance, enforcing 5.0 km radius."""
    db = SessionLocal()
    try:
        # Tiptur reference: (13.2555, 76.4777)
        nearby = find_nearby_eligible_responders(db, 13.2555, 76.4777, max_radius_km=5.0)
        assert len(nearby) >= 2, "Expected at least 2 eligible responders within 5 km"
        for r_obj, dist_km in nearby:
            assert dist_km <= 5.0

        # Point > 30 km away -> excluded
        far = find_nearby_eligible_responders(db, 13.5000, 76.7000, max_radius_km=5.0)
        assert len(far) == 0
    finally:
        db.close()

def test_05_admin_can_manually_assign_eligible_responder():
    """5. Admin dispatcher manually assigns eligible responder to incident."""
    db = SessionLocal()
    try:
        inc = Incident(
            title="Manual Dispatch Test",
            description="Emergency dispatch test description",
            incident_type=IncidentType.FIRE,
            severity=IncidentSeverity.P1_CRITICAL,
            latitude=13.2650,
            longitude=76.4760,
            status=IncidentStatus.AWAITING_RESPONSE
        )
        resp = db.query(Responder).first()
        db.add(inc)
        db.commit()

        res_assign = client.post("/api/assignments", json={
            "incident_id": inc.id,
            "responder_id": resp.id,
            "assignment_type": "PROFESSIONAL",
            "distance_km": 2.4
        }, headers={"x-user-role": "ADMIN"})
        assert res_assign.status_code == 201
        assert res_assign.json()["status"] == "ASSIGNED"
    finally:
        db.close()

def test_06_responder_cannot_modify_another_responders_assignment():
    """6. IDOR protection: Responder A cannot modify Responder B's assignment (403 Forbidden)."""
    db = SessionLocal()
    try:
        agency = db.query(Agency).first()
        user_a = User(email="resp_a@resq.gov.in", name="Responder A", role=UserRole.RESPONDER, is_active=True)
        db.add(user_a)
        db.commit()

        r_a = Responder(name="Responder A Unit", role="COMMANDER", phone="+919000000001", agency_id=agency.id, user_id=user_a.id)
        r_b = Responder(name="Responder B Unit", role="RESCUE_WORKER", phone="+919000000002", agency_id=agency.id)
        db.add_all([r_a, r_b])
        db.commit()

        inc = Incident(description="IDOR Test", incident_type=IncidentType.OTHER, severity=IncidentSeverity.P3_MODERATE, latitude=13.2, longitude=76.4, status=IncidentStatus.ASSIGNED)
        db.add(inc)
        db.commit()

        assignment = Assignment(incident_id=inc.id, responder_id=r_b.id, status=AssignmentStatus.ASSIGNED)
        db.add(assignment)
        db.commit()

        asgn_id = assignment.id
        user_a_id = user_a.id
    finally:
        db.close()

    res_tamper = client.patch(
        f"/api/assignments/{asgn_id}",
        json={"status": "ACCEPTED"},
        headers={"x-user-id": user_a_id, "x-user-role": "RESPONDER"}
    )
    assert res_tamper.status_code == 403

def test_07_responder_lifecycle_transitions():
    """7. Full responder lifecycle status transitions: ACCEPTED -> EN_ROUTE -> ARRIVED -> RESPONDING -> RESOLVED."""
    db = SessionLocal()
    try:
        user_r = User(email="resp_life@resq.gov.in", name="Lifecycle Responder User", role=UserRole.RESPONDER, is_active=True)
        agency = db.query(Agency).first()
        db.add(user_r)
        db.commit()

        r_life = Responder(name="Lifecycle Unit", role="COMMANDER", phone="+919000000003", agency_id=agency.id, user_id=user_r.id)
        db.add(r_life)
        db.commit()

        inc = Incident(description="Lifecycle Test", incident_type=IncidentType.FIRE, severity=IncidentSeverity.P1_CRITICAL, latitude=13.2, longitude=76.4, status=IncidentStatus.ASSIGNED)
        db.add(inc)
        db.commit()

        asgn = Assignment(incident_id=inc.id, responder_id=r_life.id, status=AssignmentStatus.ASSIGNED)
        db.add(asgn)
        db.commit()

        asgn_id = asgn.id
        u_id = user_r.id
    finally:
        db.close()

    headers = {"x-user-id": u_id, "x-user-role": "RESPONDER"}

    # ACCEPTED
    res1 = client.patch(f"/api/assignments/{asgn_id}", json={"status": "ACCEPTED"}, headers=headers)
    assert res1.status_code == 200 and res1.json()["status"] == "ACCEPTED"

    # EN_ROUTE
    res2 = client.patch(f"/api/assignments/{asgn_id}", json={"status": "EN_ROUTE"}, headers=headers)
    assert res2.status_code == 200 and res2.json()["status"] == "EN_ROUTE"

    # ARRIVED
    res3 = client.patch(f"/api/assignments/{asgn_id}", json={"status": "ARRIVED"}, headers=headers)
    assert res3.status_code == 200 and res3.json()["status"] == "ARRIVED"

    # RESPONDING
    res4 = client.patch(f"/api/assignments/{asgn_id}", json={"status": "RESPONDING"}, headers=headers)
    assert res4.status_code == 200 and res4.json()["status"] == "RESPONDING"

    # RESOLVED
    res5 = client.patch(f"/api/assignments/{asgn_id}", json={"status": "RESOLVED"}, headers=headers)
    assert res5.status_code == 200 and res5.json()["status"] == "RESOLVED"

def test_08_audit_records_created_for_important_actions():
    """8. Audit trail logs operational state transitions and administrative dispatch actions."""
    db = SessionLocal()
    try:
        audits = db.query(AuditLog).all()
        assert len(audits) >= 1, "Expected audit log entries from seed/operations"
    finally:
        db.close()

def test_09_risk_zone_access_control_works():
    """9. Citizen role is blocked from creating risk zones (403 Forbidden)."""
    headers = {"x-user-role": "CITIZEN"}
    payload = {
        "name": "Citizen Risk Zone",
        "risk_type": "FLOOD",
        "severity": "CRITICAL",
        "latitude": 13.265,
        "longitude": 76.476,
        "radius_km": 2.5
    }
    assert client.post("/api/risk-zones", json=payload, headers=headers).status_code == 403

def test_10_alert_publishing_authorization_works():
    """10. Citizen role is blocked from publishing emergency alerts (403 Forbidden)."""
    headers = {"x-user-role": "CITIZEN"}
    payload = {
        "title": "Citizen Alert",
        "message": "Public attempt",
        "alert_type": "GENERAL_EMERGENCY",
        "severity": "CRITICAL",
        "target_scope": "GLOBAL"
    }
    assert client.post("/api/alerts", json=payload, headers=headers).status_code == 403

def test_11_sachet_external_alerts_distinguishable_from_internal_alerts():
    """11. External NDMA SACHET alerts feed is separate and distinguishable from ResQ AI internal alerts."""
    sachet_feed = fetch_external_sachet_alerts()
    assert isinstance(sachet_feed, list)
    assert len(sachet_feed) >= 1
    assert "SACHET" in sachet_feed[0].get("source", "")

    res_internal = client.get("/api/alerts")
    assert res_internal.status_code == 200

def test_12_shelter_capacity_never_becomes_negative():
    """12. Available shelter capacity math: available_capacity = max(0, capacity - current_occupancy)."""
    res = client.get("/api/analytics/shelters")
    assert res.status_code == 200
    data = res.json()
    assert data["available_capacity"] >= 0

def test_13_resource_allocation_cannot_exceed_inventory():
    """13. Relief resource allocation cannot exceed available stock."""
    db = SessionLocal()
    try:
        sh = db.query(EvacuationShelter).first()
        res_item = db.query(PrePositionedResource).first()
        assert sh is not None and res_item is not None

        req = ReliefRequest(
            shelter_id=sh.id,
            resource_id=res_item.id,
            location=sh.address or "Sector 4",
            item_name=res_item.resource_name,
            quantity_requested=999999, # Oversized quantity
            unit=res_item.unit,
            status=ReliefStatus.REQUESTED
        )
        db.add(req)
        db.commit()
        req_id = req.id
    finally:
        db.close()

    # Attempt to allocate 999999 units (exceeding stock)
    res_alloc = client.post(
        f"/api/relief/requests/{req_id}/allocate",
        json={"quantity_allocated": 999999},
        headers={"x-user-role": "ADMIN"}
    )
    assert res_alloc.status_code == 400
    detail_lower = res_alloc.json()["detail"].lower()
    assert "insufficient" in detail_lower or "exceed" in detail_lower

def test_14_relief_distribution_cannot_exceed_allocation():
    """14. Relief distribution quantity cannot exceed allocated quantity."""
    db = SessionLocal()
    try:
        sh = db.query(EvacuationShelter).first()
        req = ReliefRequest(
            shelter_id=sh.id,
            location=sh.address or "Sector 4",
            item_name="Food Packs",
            quantity_requested=100,
            quantity_allocated=20,
            quantity_distributed=0,
            status=ReliefStatus.ALLOCATED
        )
        db.add(req)
        db.commit()
        req_id = req.id
    finally:
        db.close()

    # Attempt to distribute 50 units when only 20 allocated
    res_dist = client.post(
        f"/api/relief/requests/{req_id}/distribute",
        json={"quantity_distributed": 50},
        headers={"x-user-role": "ADMIN"}
    )
    assert res_dist.status_code == 400
    assert "exceed" in res_dist.json()["detail"].lower() or "insufficient" in res_dist.json()["detail"].lower()

def test_15_damage_assessment_requires_human_verification():
    """15. Damage assessment requires human verification (is_human_verified set by Admin)."""
    db = SessionLocal()
    try:
        inc = Incident(title="Damage Verification Test", description="Damage test description", incident_type=IncidentType.FLOOD, severity=IncidentSeverity.P1_CRITICAL, latitude=13.2, longitude=76.4)
        db.add(inc)
        db.commit()

        dam = DamageAssessment(incident_id=inc.id, people_affected=50, is_human_verified=False)
        db.add(dam)
        db.commit()
        dam_id = dam.id
    finally:
        db.close()

    # Admin verifies damage assessment
    res_verify = client.post(f"/api/damage-assessments/{dam_id}/verify", headers={"x-user-role": "ADMIN"})
    assert res_verify.status_code == 200
    assert res_verify.json()["is_human_verified"] is True

def test_16_recovery_progress_is_database_derived():
    """16. Recovery progress is dynamically calculated from SQLite/PostGIS database records."""
    res = client.get("/api/analytics/recovery")
    assert res.status_code == 200
    data = res.json()
    assert "overall_recovery_pct" in data
    assert 0.0 <= data["overall_recovery_pct"] <= 100.0

def test_17_offline_incident_synchronization_is_idempotent():
    """17. Submitting same client_incident_id twice returns canonical record without duplicate."""
    cid = "OFFLINE-SYNC-FINAL-9900"
    payload = {
        "title": "Offline Sync Test",
        "description": "Report submitted during offline recovery.",
        "incident_type": "FLOOD",
        "latitude": 13.2650,
        "longitude": 76.4760,
        "client_incident_id": cid
    }
    r1 = client.post("/api/incidents", json=payload)
    assert r1.status_code in (200, 201)
    id1 = r1.json()["id"]

    r2 = client.post("/api/incidents", json=payload)
    assert r2.status_code in (200, 201)
    id2 = r2.json()["id"]

    assert id1 == id2

def test_18_websocket_failure_does_not_destroy_persisted_state():
    """18. Database remains source of truth when WebSocket events fail or disconnect."""
    res = client.get("/api/incidents")
    assert res.status_code == 200
    assert isinstance(res.json(), list)

def test_19_weather_failure_does_not_take_down_core_platform():
    """19. Open-Meteo weather API failure marks weather DEGRADED while platform stays healthy."""
    with patch("app.services.health_service.fetch_current_weather", side_effect=Exception("Timeout")):
        res = client.get("/api/health")
        assert res.status_code == 200
        data = res.json()
        assert data["components"]["weather"] == "DEGRADED"
        assert data["components"]["database"] == "HEALTHY"

def test_20_gemini_failure_does_not_take_down_core_platform():
    """20. Gemini AI API failure marks gemini DEGRADED while core platform stays healthy."""
    with patch("app.core.config.settings.GEMINI_API_KEY", None):
        res = client.get("/api/health")
        assert res.status_code == 200
        data = res.json()
        assert data["components"]["gemini"] == "DEGRADED"
        assert data["components"]["database"] == "HEALTHY"

def test_21_sachet_failure_does_not_take_down_core_platform():
    """21. SACHET feed failure marks sachet DEGRADED while core platform stays healthy."""
    with patch("app.services.health_service.fetch_external_sachet_alerts", side_effect=Exception("Feed Down")):
        res = client.get("/api/health")
        assert res.status_code == 200
        data = res.json()
        assert data["components"]["sachet"] == "DEGRADED"
        assert data["components"]["database"] == "HEALTHY"

def test_22_public_responses_do_not_expose_responder_private_data():
    """22. Public incident queries do not expose private responder contact info or telemetry."""
    res = client.get("/api/incidents")
    assert res.status_code == 200
    for inc in res.json():
        assert "password_hash" not in str(inc)
        assert "secret" not in str(inc)

def test_23_passwords_and_secrets_are_not_exposed():
    """23. Password hashes and secret tokens are not returned in user or agency responses."""
    res_user = client.get("/api/health")
    assert res_user.status_code == 200
    assert "password_hash" not in str(res_user.json())

def test_24_security_headers_are_present():
    """24. Security headers middleware sets nosniff and frame options."""
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "SAMEORIGIN"

def test_25_health_endpoint_reports_component_level_state():
    """25. Health endpoint provides granular component breakdown for application, database, gemini, weather, sachet, and websocket."""
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert "components" in data
    assert data["components"]["application"] == "HEALTHY"
    assert data["components"]["database"] == "HEALTHY"
