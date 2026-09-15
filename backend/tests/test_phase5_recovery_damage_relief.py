import pytest
from datetime import datetime
from fastapi.testclient import TestClient
from app.main import app
from app.core.database import SessionLocal
from app.models.incident import Incident, IncidentStatus, IncidentSeverity, IncidentType
from app.models.user import User, UserRole
from app.models.agency import Agency
from app.models.damage import DamageAssessment, AssessmentStatus, DamageLevel
from app.models.relief import ReliefRequest, ReliefType, ReliefPriority, ReliefStatus
from app.models.recovery import RecoveryTask, RecoveryTaskType, RecoveryPriority, RecoveryTaskStatus
from app.models.shelter import EvacuationShelter, PrePositionedResource
from app.models.audit_log import AuditLog
from app.seed import seed_database

client = TestClient(app)

@pytest.fixture(scope="function", autouse=True)
def setup_clean_phase5_database():
    """Ensure clean seeded database before each test run."""
    seed_database(clean_incidents=True)
    yield

def _get_demo_admin():
    db = SessionLocal()
    admin = db.query(User).filter(User.role == UserRole.ADMIN).first()
    db.close()
    return admin

def _get_demo_incident():
    db = SessionLocal()
    inc = db.query(Incident).first()
    if not inc:
        inc = Incident(
            incident_type=IncidentType.FLOOD,
            severity=IncidentSeverity.P2_HIGH,
            title="Simulated Tiptur Flood",
            description="Heavy rain inundation",
            latitude=13.265,
            longitude=76.476,
            status=IncidentStatus.RESOLVED,
            location_name="Tiptur Sub-basin"
        )
        db.add(inc)
        db.commit()
        db.refresh(inc)
    db.close()
    return inc

def _get_demo_agency():
    db = SessionLocal()
    agency = db.query(Agency).first()
    db.close()
    return agency

# -----------------------------------------------------------------------------
# 1. DAMAGE & IMPACT ASSESSMENT TESTS
# -----------------------------------------------------------------------------

def test_1_create_damage_assessment():
    """Create damage assessment for a resolved incident and check persisted numbers."""
    inc = _get_demo_incident()
    admin = _get_demo_admin()

    res = client.post(
        f"/api/incidents/{inc.id}/damage",
        json={
            "assessed_by": "Senior Inspector",
            "people_affected": 45,
            "people_evacuated": 30,
            "people_injured": 5,
            "fatalities": 0,
            "buildings_damaged": 8,
            "roads_damaged": 2,
            "vehicles_damaged": 3,
            "infrastructure_damaged": 1,
            "estimated_damage_level": "HIGH",
            "summary": "Verified street flooding and structural road cracks"
        },
        headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"}
    )
    assert res.status_code == 201
    data = res.json()
    assert data["incident_id"] == str(inc.id)
    assert data["people_affected"] == 45
    assert data["estimated_damage_level"] == "HIGH"
    assert data["is_human_verified"] is False
    assert "AI-assisted assessment — requires human verification" in data["disclaimer"]

    # Verify audit log recorded
    db = SessionLocal()
    audit = db.query(AuditLog).filter(AuditLog.action == "DAMAGE_ASSESSMENT_CREATED").first()
    assert audit is not None
    db.close()

def test_2_damage_assessment_validation_no_negatives():
    """Validation prevents negative numerical values in damage assessments."""
    inc = _get_demo_incident()
    admin = _get_demo_admin()

    res = client.post(
        f"/api/incidents/{inc.id}/damage",
        json={
            "people_affected": -10,
            "fatalities": -1
        },
        headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"}
    )
    assert res.status_code in [400, 422]

def test_3_damage_assessment_human_verification():
    """Human verification requires Admin role and updates verification badge."""
    inc = _get_demo_incident()
    admin = _get_demo_admin()

    # Create assessment
    res_create = client.post(
        f"/api/incidents/{inc.id}/damage",
        json={
            "people_affected": 20,
            "estimated_damage_level": "MODERATE",
            "summary": "Moderate storm damage"
        },
        headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"}
    )
    dmg_id = res_create.json()["id"]

    # Citizen verification attempt (403 forbidden)
    res_cit = client.post(
        f"/api/damage-assessments/{dmg_id}/verify",
        json={"verifier_name": "Citizen User"},
        headers={"x-user-role": "CITIZEN"}
    )
    assert res_cit.status_code == 403

    # Admin verification success
    res_verify = client.post(
        f"/api/damage-assessments/{dmg_id}/verify",
        json={"verifier_name": "Chief Disaster Controller"},
        headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"}
    )
    assert res_verify.status_code == 200
    data = res_verify.json()
    assert data["is_human_verified"] is True
    assert data["verified_by"] is not None
    assert data["verified_at"] is not None

def test_4_ai_damage_analysis_endpoint_has_disclaimer():
    """AI damage analysis returns disclaimer and does not invent human verified numbers."""
    inc = _get_demo_incident()

    res = client.post(
        f"/api/incidents/{inc.id}/analyze-damage-evidence",
        json={"image_urls": ["http://localhost/test_image.jpg"]}
    )
    assert res.status_code == 200
    data = res.json()
    assert "disclaimer" in data
    assert "AI-assisted assessment — requires human verification" in data["disclaimer"]
    assert "ai_classification" in data

# -----------------------------------------------------------------------------
# 2. RELIEF REQUESTS & DISTRIBUTION TESTS
# -----------------------------------------------------------------------------

def test_5_create_and_approve_relief_request():
    """Create relief request and approve via Admin endpoint."""
    admin = _get_demo_admin()
    agency = _get_demo_agency()

    res_create = client.post(
        "/api/relief/requests",
        json={
            "relief_type": "WATER",
            "item_name": "Clean Drinking Water Packets",
            "quantity_requested": 500,
            "unit": "Liters",
            "priority": "HIGH",
            "requesting_agency_id": str(agency.id) if agency else None,
            "location": "Tiptur Relief Shelter #1"
        },
        headers={"x-user-role": "ADMIN"}
    )
    assert res_create.status_code in [200, 201]
    rel_id = res_create.json()["id"]

    # Approve
    res_app = client.post(
        f"/api/relief/requests/{rel_id}/approve",
        headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"}
    )
    assert res_app.status_code == 200
    assert res_app.json()["status"] == "APPROVED"

def test_6_allocate_and_distribute_relief_quantity_rules():
    """Verify allocation <= requested and distribution <= allocated."""
    admin = _get_demo_admin()

    # Create request for 200 L
    res_create = client.post(
        "/api/relief/requests",
        json={
            "relief_type": "WATER",
            "item_name": "Potable Water Supply",
            "quantity_requested": 200,
            "unit": "Liters",
            "priority": "CRITICAL"
        },
        headers={"x-user-role": "ADMIN"}
    )
    assert res_create.status_code in [200, 201]
    rel_id = res_create.json()["id"]

    # Approve
    client.post(f"/api/relief/requests/{rel_id}/approve", headers={"x-user-role": "ADMIN"})

    # Attempt to allocate more than requested (250 > 200 -> 400 error)
    res_bad_alloc = client.post(
        f"/api/relief/requests/{rel_id}/allocate",
        json={"quantity": 250},
        headers={"x-user-role": "ADMIN"}
    )
    assert res_bad_alloc.status_code == 400
    assert "exceed requested" in res_bad_alloc.json()["detail"].lower()

    # Valid allocation (150 L)
    res_alloc = client.post(
        f"/api/relief/requests/{rel_id}/allocate",
        json={"quantity": 150},
        headers={"x-user-role": "ADMIN"}
    )
    assert res_alloc.status_code == 200
    assert res_alloc.json()["quantity_allocated"] == 150

    # Attempt to distribute more than allocated (180 > 150 -> 400 error)
    res_bad_distrib = client.post(
        f"/api/relief/requests/{rel_id}/distribute",
        json={"quantity": 180},
        headers={"x-user-role": "ADMIN"}
    )
    assert res_bad_distrib.status_code == 400
    assert "exceed allocated" in res_bad_distrib.json()["detail"].lower()

    # Valid distribution (120 L)
    res_distrib = client.post(
        f"/api/relief/requests/{rel_id}/distribute",
        json={"quantity": 120},
        headers={"x-user-role": "ADMIN"}
    )
    assert res_distrib.status_code == 200
    data_distrib = res_distrib.json()
    assert data_distrib["quantity_distributed"] == 120
    assert data_distrib["status"] == "IN_DISTRIBUTION"

def test_7_relief_allocation_deducts_resource_inventory():
    """Allocating relief from pre-positioned resource inventory deducts stock."""
    admin = _get_demo_admin()
    db = SessionLocal()
    resource = db.query(PrePositionedResource).first()
    if not resource:
        resource = PrePositionedResource(
            resource_name="Test Water Stock",
            resource_category="WATER",
            quantity=100,
            unit="Liters",
            latitude=13.265,
            longitude=76.476
        )
        db.add(resource)
        db.commit()
        db.refresh(resource)

    resource.quantity = 100
    db.commit()

    initial_stock = resource.quantity
    res_id = str(resource.id)
    res_name = resource.resource_name
    res_unit = resource.unit
    db.close()

    # Create request
    res_create = client.post(
        "/api/relief/requests",
        json={
            "relief_type": "WATER",
            "item_name": res_name,
            "quantity_requested": 5,
            "unit": res_unit,
            "priority": "HIGH"
        },
        headers={"x-user-role": "ADMIN"}
    )
    assert res_create.status_code in [200, 201]
    rel_id = res_create.json()["id"]
    client.post(f"/api/relief/requests/{rel_id}/approve", headers={"x-user-role": "ADMIN"})

    # Allocate linked to resource
    res_alloc = client.post(
        f"/api/relief/requests/{rel_id}/allocate",
        json={"quantity": 5, "resource_id": res_id},
        headers={"x-user-role": "ADMIN"}
    )
    assert res_alloc.status_code == 200

    # Verify inventory deducted
    db = SessionLocal()
    updated_resource = db.query(PrePositionedResource).get(res_id)
    assert updated_resource.quantity == initial_stock - 5
    db.close()

# -----------------------------------------------------------------------------
# 3. RECOVERY TASK MANAGEMENT TESTS
# -----------------------------------------------------------------------------

def test_8_create_and_manage_recovery_task_lifecycle():
    """Create recovery task, start, update progress, and complete (100%)."""
    admin = _get_demo_admin()
    agency = _get_demo_agency()

    # Create task
    res_create = client.post(
        "/api/recovery/tasks",
        json={
            "title": "Clear NH-206 Road Obstructions",
            "description": "Remove fallen trees and landslide debris",
            "task_type": "ROAD_REPAIR",
            "responsible_agency_id": str(agency.id),
            "priority": "HIGH"
        },
        headers={"x-user-id": str(admin.id), "x-user-role": "ADMIN"}
    )
    assert res_create.status_code in [200, 201]
    task_id = res_create.json()["id"]
    assert res_create.json()["status"] == "PLANNED"
    assert res_create.json()["progress_percent"] == 0

    # Start task
    res_start = client.post(
        f"/api/recovery/tasks/{task_id}/start",
        headers={"x-user-role": "ADMIN"}
    )
    assert res_start.status_code == 200
    assert res_start.json()["status"] == "IN_PROGRESS"
    assert res_start.json()["started_at"] is not None

    # Patch progress to 60%
    res_patch = client.patch(
        f"/api/recovery/tasks/{task_id}",
        json={"progress_percent": 60},
        headers={"x-user-role": "ADMIN"}
    )
    assert res_patch.status_code == 200
    assert res_patch.json()["progress_percent"] == 60

    # Complete task
    res_complete = client.post(
        f"/api/recovery/tasks/{task_id}/complete",
        headers={"x-user-role": "ADMIN"}
    )
    assert res_complete.status_code == 200
    assert res_complete.json()["status"] == "COMPLETED"
    assert res_complete.json()["progress_percent"] == 100
    assert res_complete.json()["completed_at"] is not None

def test_9_recovery_progress_validation():
    """Progress must be between 0 and 100 inclusive."""
    admin = _get_demo_admin()
    agency = _get_demo_agency()

    res_create = client.post(
        "/api/recovery/tasks",
        json={
            "title": "Substation Water Pumping",
            "task_type": "POWER_RESTORATION",
            "responsible_agency_id": str(agency.id)
        },
        headers={"x-user-role": "ADMIN"}
    )
    assert res_create.status_code in [200, 201]
    task_id = res_create.json()["id"]

    # Invalid >100 progress
    res_invalid = client.patch(
        f"/api/recovery/tasks/{task_id}",
        json={"progress_percent": 150},
        headers={"x-user-role": "ADMIN"}
    )
    assert res_invalid.status_code in [400, 422]

def test_10_recovery_overview_metrics_calculated_from_db():
    """Recovery metrics compute overall_recovery_pct strictly from DB state."""
    res = client.get("/api/recovery/tasks")
    assert res.status_code == 200
    data = res.json()
    assert "total_tasks" in data
    assert "completed_tasks" in data
    assert "overall_recovery_pct" in data

    if data["total_tasks"] > 0:
        expected_pct = (data["completed_tasks"] / data["total_tasks"]) * 100.0
        assert abs(data["overall_recovery_pct"] - expected_pct) < 0.1

# -----------------------------------------------------------------------------
# 4. CITIZEN PRIVACY & AUTHORIZATION TESTS
# -----------------------------------------------------------------------------

def test_11_citizen_cannot_modify_operational_data():
    """Citizens receive HTTP 403 when trying to approve relief or verify damage."""
    res_verify = client.post(
        "/api/damage-assessments/some-id/verify",
        json={"verifier_name": "Unauthorized Citizen"},
        headers={"x-user-role": "CITIZEN"}
    )
    assert res_verify.status_code == 403

    res_approve = client.post(
        "/api/relief/requests/some-id/approve",
        headers={"x-user-role": "CITIZEN"}
    )
    assert res_approve.status_code == 403

    res_recovery = client.post(
        "/api/recovery/tasks",
        json={"title": "Unauthorized Task", "task_type": "ROAD_REPAIR", "responsible_agency_id": "none"},
        headers={"x-user-role": "CITIZEN"}
    )
    assert res_recovery.status_code == 403
