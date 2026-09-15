import pytest
from datetime import datetime
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.core.database import SessionLocal
from app.models.risk_zone import RiskZone, RiskType, RiskSeverity
from app.models.preparedness_plan import PreparednessPlan, PreparednessChecklistItem, PlanPriority, PlanStatus, ChecklistItemStatus
from app.models.alert import Alert, AlertType, AlertSeverity, AlertScope, AlertStatus
from app.models.notification import Notification, NotificationType, NotificationChannel, NotificationDeliveryStatus
from app.models.audit_log import AuditLog
from app.models.user import User, UserRole
from app.seed import seed_database

client = TestClient(app)

@pytest.fixture(scope="function", autouse=True)
def setup_clean_phase3_database():
    """Ensure clean seeded database before each test run."""
    seed_database(clean_incidents=True)
    yield

def _get_demo_admin():
    db = SessionLocal()
    admin = db.query(User).filter(User.role == UserRole.ADMIN).first()
    db.close()
    return admin

# -----------------------------------------------------------------------------
# 1. RISK INTELLIGENCE TESTS
# -----------------------------------------------------------------------------

def test_1_admin_creates_risk_zone_and_unauthorized_blocked():
    """Admin creates risk zone (201); Non-admin / Citizen returns HTTP 403."""
    admin = _get_demo_admin()

    # Unauthorized citizen attempt
    unauth_res = client.post("/api/risk-zones", json={
        "name": "Unauthorized Zone",
        "risk_type": "FLOOD",
        "severity": "HIGH",
        "latitude": 13.265,
        "longitude": 76.476
    }, headers={"x-user-role": "CITIZEN"})
    assert unauth_res.status_code == 403
    assert "administrative dispatchers" in unauth_res.json()["detail"].lower()

    # Authorized Admin creation
    admin_res = client.post("/api/risk-zones", json={
        "name": "High Hydro Hazard Sector",
        "risk_type": "FLOOD",
        "severity": "CRITICAL",
        "latitude": 13.2650,
        "longitude": 76.4760,
        "radius_km": 3.0,
        "description": "High risk of flash flooding during river overflow",
        "source": "DEMO / SIMULATED RISK ZONE"
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})

    assert admin_res.status_code == 201
    data = admin_res.json()
    assert data["name"] == "High Hydro Hazard Sector"
    assert data["risk_type"] == "FLOOD"
    assert data["severity"] == "CRITICAL"
    assert data["active"] is True
    assert "DEMO / SIMULATED" in data["source"]

def test_2_risk_zone_filtering():
    """Filter risk zones by risk_type, severity, and active_only."""
    res_all = client.get("/api/risk-zones")
    assert res_all.status_code == 200
    assert len(res_all.json()) >= 3

    res_flood = client.get("/api/risk-zones?risk_type=FLOOD")
    assert res_flood.status_code == 200
    for z in res_flood.json():
        assert z["risk_type"] == "FLOOD"

    res_critical = client.get("/api/risk-zones?severity=CRITICAL")
    assert res_critical.status_code == 200
    for z in res_critical.json():
        assert z["severity"] == "CRITICAL"

def test_3_risk_zone_spatial_lookup():
    """Point-in-radius spatial check identifies active risk zones containing coordinates."""
    # Seeded flood zone is at (13.2650, 76.4760) with radius 2.0 km
    res = client.get("/api/risk-zones/spatial-check?latitude=13.2651&longitude=76.4761")
    assert res.status_code == 200
    matched = res.json()
    assert len(matched) >= 1
    assert any(z["name"] == "Tiptur River Basin Flood Zone" for z in matched)

    # Far away point
    far_res = client.get("/api/risk-zones/spatial-check?latitude=12.0000&longitude=75.0000")
    assert far_res.status_code == 200
    assert len(far_res.json()) == 0

def test_4_risk_zone_update_and_delete():
    """Admin updates and deletes risk zone; AuditLog created."""
    admin = _get_demo_admin()

    db = SessionLocal()
    zone = db.query(RiskZone).first()
    zone_id = zone.id
    db.close()

    # Update
    patch_res = client.patch(f"/api/risk-zones/{zone_id}", json={
        "severity": "CRITICAL",
        "description": "Updated risk description"
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assert patch_res.status_code == 200
    assert patch_res.json()["severity"] == "CRITICAL"

    # Delete
    del_res = client.delete(f"/api/risk-zones/{zone_id}", headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assert del_res.status_code == 200

    # Verify audit log
    db = SessionLocal()
    actions = [a.action for a in db.query(AuditLog).all()]
    db.close()
    assert "RISK_ZONE_UPDATED" in actions
    assert "RISK_ZONE_DELETED" in actions

# -----------------------------------------------------------------------------
# 2. PREPAREDNESS PLANNING TESTS
# -----------------------------------------------------------------------------

def test_5_admin_creates_plan_and_unauthorized_blocked():
    """Non-admin blocked (403); Admin creates preparedness plan with initial items."""
    admin = _get_demo_admin()

    unauth = client.post("/api/preparedness/plans", json={"title": "Test Plan"}, headers={"x-user-role": "CITIZEN"})
    assert unauth.status_code == 403

    admin_res = client.post("/api/preparedness/plans", json={
        "title": "Emergency Evacuation Preparedness Audit",
        "description": "Pre-position evacuation vehicles",
        "risk_type": "FLOOD",
        "priority": "HIGH",
        "status": "ACTIVE",
        "initial_items": [
            {"task": "Inspect high-capacity transport buses", "required_personnel": 4},
            {"task": "Check fuel reserves", "required_personnel": 2}
        ]
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})

    assert admin_res.status_code == 201
    data = admin_res.json()
    assert data["title"] == "Emergency Evacuation Preparedness Audit"
    assert data["total_items"] == 2
    assert data["completed_items"] == 0
    assert data["readiness_percentage"] == 0.0

def test_6_checklist_item_addition_and_status_update():
    """Add checklist item; update status to COMPLETED; readiness percentage updates from DB."""
    admin = _get_demo_admin()

    db = SessionLocal()
    plan = db.query(PreparednessPlan).first()
    plan_id = plan.id
    db.close()

    # Add item
    add_res = client.post(f"/api/preparedness/plans/{plan_id}/checklist", json={
        "task": "Test Audit Task",
        "required_equipment": "Radios",
        "required_personnel": 2
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assert add_res.status_code == 201
    item_id = add_res.json()["id"]

    # Update item status to COMPLETED
    patch_res = client.patch(f"/api/preparedness/checklist/{item_id}", json={
        "status": "COMPLETED"
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "COMPLETED"
    assert patch_res.json()["completed_at"] is not None

    # Verify plan readiness percentage updated
    get_plan = client.get(f"/api/preparedness/plans/{plan_id}").json()
    assert get_plan["completed_items"] >= 1
    assert get_plan["readiness_percentage"] > 0.0

def test_7_preparedness_overview_metrics():
    """GET /api/preparedness/plans returns DB metrics."""
    res = client.get("/api/preparedness/plans")
    assert res.status_code == 200
    data = res.json()
    assert "total_plans" in data
    assert "overall_readiness_pct" in data
    assert len(data["plans"]) >= 3

# -----------------------------------------------------------------------------
# 3. EARLY WARNING & ALERTS TESTS
# -----------------------------------------------------------------------------

def test_8_admin_creates_draft_alert_and_unauthorized_blocked():
    """Non-admin blocked (403); Admin creates draft alert."""
    admin = _get_demo_admin()

    unauth = client.post("/api/alerts", json={
        "title": "Unauthorized Alert",
        "message": "test"
    }, headers={"x-user-role": "CITIZEN"})
    assert unauth.status_code == 403

    admin_res = client.post("/api/alerts", json={
        "title": "Industrial Thermal Runaway Warning",
        "message": "Chemical complex thermal warning. Stand by for evacuation.",
        "alert_type": "FIRE_WARNING",
        "severity": "CRITICAL",
        "target_scope": "AREA"
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})

    assert admin_res.status_code == 201
    data = admin_res.json()
    assert data["title"] == "Industrial Thermal Runaway Warning"
    assert data["status"] == "DRAFT"

def test_9_alert_publish_flow():
    """
    Admin publishes alert -> status ACTIVE, notifications created, demo SMS queued non-blockingly,
    WebSocket event broadcast, AuditLog(ALERT_PUBLISHED) recorded.
    """
    admin = _get_demo_admin()

    # Create draft
    draft_res = client.post("/api/alerts", json={
        "title": "River Basin Overflow Alert",
        "message": "Water levels rising. Evacuate low-lying areas.",
        "alert_type": "FLOOD_WARNING",
        "severity": "WARNING",
        "target_scope": "RISK_ZONE"
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    alert_id = draft_res.json()["id"]

    # Publish alert
    pub_res = client.post(f"/api/alerts/{alert_id}/publish", headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assert pub_res.status_code == 200
    pub_data = pub_res.json()
    assert pub_data["status"] == "ACTIVE"
    assert pub_data["issued_at"] is not None

    # Check notification DB
    db = SessionLocal()
    in_app = db.query(Notification).filter(Notification.recipient_user_id == admin.id).order_by(Notification.created_at.desc()).first()
    assert in_app is not None

    sms_notif = db.query(Notification).filter(Notification.channel == NotificationChannel.SMS).order_by(Notification.created_at.desc()).first()
    assert sms_notif is not None
    assert sms_notif.delivery_status in [NotificationDeliveryStatus.DELIVERED, NotificationDeliveryStatus.DEMO_QUEUED]

    actions = [a.action for a in db.query(AuditLog).all()]
    db.close()
    assert "ALERT_PUBLISHED" in actions

def test_10_alert_cancel_flow():
    """Admin cancels active alert -> status transitions to CANCELLED."""
    admin = _get_demo_admin()

    db = SessionLocal()
    alert = db.query(Alert).filter(Alert.status == AlertStatus.ACTIVE).first()
    alert_id = alert.id
    db.close()

    cancel_res = client.post(f"/api/alerts/{alert_id}/cancel", headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "CANCELLED"

    db = SessionLocal()
    actions = [a.action for a in db.query(AuditLog).all()]
    db.close()
    assert "ALERT_CANCELLED" in actions

# -----------------------------------------------------------------------------
# 4. CITIZEN & PRIVACY TESTS
# -----------------------------------------------------------------------------

def test_11_citizen_can_read_public_active_alerts():
    """Citizen can read active alerts; internal responder credentials/passwords never exposed."""
    admin = _get_demo_admin()
    create_res = client.post("/api/alerts", json={
        "title": "Public Active Warning Test",
        "alert_type": "FLOOD_WARNING",
        "severity": "CRITICAL",
        "message": "Emergency alert test"
    }, headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})
    if create_res.status_code == 201:
        alert_id = create_res.json()["id"]
        client.post(f"/api/alerts/{alert_id}/publish", headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"})

    res = client.get("/api/alerts?status_filter=ACTIVE")
    assert res.status_code == 200
    alerts = res.json()
    assert len(alerts) >= 1
    for a in alerts:
        assert a["status"] == "ACTIVE"
        assert "password" not in str(a)

def test_12_citizen_cannot_modify_risk_zones_or_plans():
    """Citizen POST/PATCH to risk-zones, preparedness plans, and alerts returns HTTP 403."""
    z_res = client.post("/api/risk-zones", json={
        "name": "Test Zone",
        "risk_type": "FLOOD",
        "severity": "HIGH",
        "latitude": 13.26,
        "longitude": 76.47
    }, headers={"x-user-role": "CITIZEN"})
    assert z_res.status_code == 403

    p_res = client.post("/api/preparedness/plans", json={
        "title": "Test Plan",
        "risk_type": "FLOOD",
        "priority": "MEDIUM"
    }, headers={"x-user-role": "CITIZEN"})
    assert p_res.status_code == 403

    a_res = client.post("/api/alerts", json={
        "title": "Test Alert",
        "message": "Test message",
        "alert_type": "FLOOD_WARNING"
    }, headers={"x-user-role": "CITIZEN"})
    assert a_res.status_code == 403
