import pytest
from app.models.user import User, UserRole
from app.models.agency import Agency, AgencyType, AgencyStatus, VerificationStatus, OperationalStatus
from app.models.responder import Responder
from app.models.responder_capability import CapabilityType
from app.models.responder_location import LocationSource
from app.models.incident import Incident, IncidentType, IncidentSeverity, IncidentStatus, IncidentSource
from app.models.community_contributor import CommunityContributor, Contribution
from app.models.audit_log import AuditLog

def test_admin_bootstrap_and_rejection(client, db):
    # Ensure no admin exists
    db.query(User).filter(User.role.in_([UserRole.ADMIN, UserRole.SUPER_ADMIN])).delete()
    db.commit()

    # 1. Check status
    status_res = client.get("/api/auth/status")
    assert status_res.status_code == 200
    assert status_res.json()["admin_exists"] is False
    assert status_res.json()["registration_open"] is True

    # 2. Register first admin
    admin_payload = {
        "name": "Primary Admin",
        "email": "lead.admin@resq.ai",
        "phone": "+91 8134-220001",
        "password": "SecureAdminPassword!2026",
    }
    reg_res = client.post("/api/auth/admin/register", json=admin_payload)
    assert reg_res.status_code == 201
    data = reg_res.json()
    assert "access_token" in data
    assert data["user"]["email"] == "lead.admin@resq.ai"
    assert "password" not in data["user"]
    assert "password_hash" not in data["user"]

    # 3. Status now indicates admin exists and registration is closed
    status_res2 = client.get("/api/auth/status")
    assert status_res2.status_code == 200
    assert status_res2.json()["admin_exists"] is True
    assert status_res2.json()["registration_open"] is False

    # 4. Attempt to register a second admin must be rejected server-side with 403 Forbidden
    second_payload = {
        "name": "Attacker Admin",
        "email": "hacker@evil.org",
        "password": "MaliciousPassword123",
    }
    reject_res = client.post("/api/auth/admin/register", json=second_payload)
    assert reject_res.status_code == 403
    assert "registration is closed" in reject_res.json()["detail"].lower()

def test_admin_and_responder_login(client, db):
    # Clean and setup test admin
    db.query(User).filter(User.email == "login.admin@resq.ai").delete()
    db.commit()

    from app.core.security import hash_password
    admin = User(
        name="Login Tester",
        email="login.admin@resq.ai",
        password_hash=hash_password("CorrectAdminPwd#1"),
        role=UserRole.ADMIN,
        is_active=True,
    )
    db.add(admin)
    db.commit()

    # 1. Test wrong password -> 401
    bad_res = client.post("/api/auth/login", json={
        "email": "login.admin@resq.ai",
        "password": "WrongPasswordXYZ",
    })
    assert bad_res.status_code == 401

    # 2. Test correct password -> 200 with JWT
    ok_res = client.post("/api/auth/login", json={
        "email": "login.admin@resq.ai",
        "password": "CorrectAdminPwd#1",
    })
    assert ok_res.status_code == 200
    token_data = ok_res.json()
    assert "access_token" in token_data
    assert token_data["user"]["name"] == "Login Tester"

    # 3. Verify /api/auth/me with Bearer token
    headers = {"Authorization": f"Bearer {token_data['access_token']}"}
    me_res = client.get("/api/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "login.admin@resq.ai"

def test_agency_and_responder_persistent_identity(client, db):
    # 1. Create demonstration agency
    agency_payload = {
        "name": "Tiptur Fast Fire Squad",
        "agency_type": "FIRE_RESCUE",
        "registration_id": "AGY-TEST-999",
        "description": "Demonstration Fire Unit for Unit Testing",
        "contact_phone": "+91 8134-999999",
        "contact_email": "testfire@tiptur.gov.demo",
        "operating_region": "Tiptur Industrial Sector",
        "latitude": 13.2625,
        "longitude": 76.4788,
        "status": "ACTIVE",
        "is_demo": True,
        "capabilities": ["FIRE_SUPPRESSION", "SEARCH_RESCUE"],
    }
    agy_res = client.post("/api/agencies", json=agency_payload)
    assert agy_res.status_code == 201
    agency_id = agy_res.json()["id"]

    # 2. Create responder under this agency with normalized capabilities and login account
    resp_payload = {
        "agency_id": agency_id,
        "name": "Kavitha N",
        "role": "Rescue Specialist",
        "designation": "Staff Sergeant",
        "email": "kavitha.rescue@resq.ai",
        "password": "KavithaRescuePwd@1",
        "phone": "+91 98888 11111",
        "operating_radius_km": 12.0,
        "latitude": 13.2630,
        "longitude": 76.4790,
        "capabilities": ["FIRE_SUPPRESSION", "SEARCH_RESCUE"],
        "source": "DEMO_SIMULATION",
    }
    resp_res = client.post("/api/responders", json=resp_payload)
    assert resp_res.status_code == 201
    resp_data = resp_res.json()
    responder_id = resp_data["id"]
    assert resp_data["user_id"] is not None
    assert "FIRE_SUPPRESSION" in resp_data["capabilities"]
    assert "SEARCH_RESCUE" in resp_data["capabilities"]

    # 3. Verify responder can log in with their credentials
    login_res = client.post("/api/auth/login", json={
        "email": "kavitha.rescue@resq.ai",
        "password": "KavithaRescuePwd@1",
    })
    assert login_res.status_code == 200
    assert login_res.json()["user"]["role"] == "RESPONDER"

    # 4. Verify synthetic/demo responder location update
    loc_payload = {
        "latitude": 13.2650,
        "longitude": 76.4810,
        "accuracy_meters": 6.5,
        "source": "DEMO_SIMULATION",
    }
    loc_res = client.post(f"/api/responders/{responder_id}/location", json=loc_payload)
    assert loc_res.status_code == 201
    assert loc_res.json()["source"] == "DEMO_SIMULATION"

    # 5. Check location history breadcrumbs
    hist_res = client.get(f"/api/responders/{responder_id}/locations")
    assert hist_res.status_code == 200
    assert len(hist_res.json()) >= 2  # initial + updated

def test_anonymous_citizen_incident_reporting(client, db):
    # A public citizen submits emergency report without authentication
    payload = {
        "title": "Public Road Chemical Leak",
        "incident_type": "OTHER",
        "description": "Pungent smelling vapor escaping overturned small cylinder",
        "severity": "P2_HIGH",
        "source": "SOS",
        "location_name": "Tiptur Bypass Market",
        "latitude": 13.2610,
        "longitude": 76.4760,
    }
    res = client.post("/api/incidents", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert data["reported_by_user_id"] is None
    assert data["reporter_name"] == "Anonymous Citizen"

def test_incident_outcome_and_closure(client, db):
    # 1. Create active incident
    inc = Incident(
        public_incident_id="INC-OUTCOME-01",
        title="Warehouse Electrical Flare",
        incident_type=IncidentType.FIRE,
        description="Transformer spark at warehouse",
        severity=IncidentSeverity.P1_CRITICAL,
        source=IncidentSource.TEXT,
        location_name="Tiptur Sector 4",
        latitude=13.2640,
        longitude=76.4780,
        status=IncidentStatus.AWAITING_RESPONSE,
    )
    db.add(inc)
    db.commit()
    db.refresh(inc)

    pub_id = inc.public_incident_id

    # 2. Record outcome
    outcome_payload = {
        "people_rescued": 6,
        "people_evacuated": 14,
        "people_injured": 1,
        "people_transported": 1,
        "fatalities": 0,
        "resolution_summary": "Fire contained within 25 minutes. All warehouse staff evacuated safely.",
    }
    res = client.post(f"/api/incidents/{pub_id}/outcome", json=outcome_payload)
    assert res.status_code == 201
    data = res.json()
    assert data["people_rescued"] == 6
    assert data["people_evacuated"] == 14

    # Verify incident status is now RESOLVED
    inc_res = client.get(f"/api/incidents/{pub_id}")
    assert inc_res.status_code == 200
    assert inc_res.json()["status"] == "RESOLVED"

def test_community_contributor_and_contributions(client, db):
    # 1. Create initial incident to attach contribution
    inc = Incident(
        public_incident_id="INC-HERO-01",
        title="Flash Inundation at Underpass",
        incident_type=IncidentType.FLOOD,
        description="Water clogged under railway underpass",
        severity=IncidentSeverity.P2_HIGH,
        source=IncidentSource.TEXT,
        location_name="Railway Underpass, Tiptur",
        latitude=13.2600,
        longitude=76.4750,
        status=IncidentStatus.AWAITING_RESPONSE,
    )
    db.add(inc)
    db.commit()
    db.refresh(inc)

    # 2. Record community contribution without user having an account
    contrib_payload = {
        "incident_id": "INC-HERO-01",
        "contributor_name": "Manjunath K",
        "contributor_phone": "+91 97777 66666",
        "contribution_type": "RESCUE_ASSISTANCE",
        "description": "Used personal tractor to pull stranded auto-rickshaw and passengers out of deep water.",
        "people_assisted": 3,
        "points_awarded": 30,
    }
    res = client.post("/api/contributors/contributions", json=contrib_payload)
    assert res.status_code == 201
    contrib_data = res.json()
    contributor_id = contrib_data["contributor_id"]

    # 3. Check contributor profile
    c_res = client.get(f"/api/contributors/{contributor_id}")
    assert c_res.status_code == 200
    c_data = c_res.json()
    assert c_data["name"] == "Manjunath K"
    assert c_data["total_contributions"] == 1
    assert c_data["total_incidents_helped"] == 1

    # 4. Same person helps in a second emergency -> verify contributor is reused and metrics accumulate
    inc2 = Incident(
        public_incident_id="INC-HERO-02",
        title="Fallen Tree on Road",
        incident_type=IncidentType.OTHER,
        description="Tree blocking ambulance path",
        severity=IncidentSeverity.P3_MODERATE,
        source=IncidentSource.TEXT,
        location_name="Tiptur Main Road",
        latitude=13.2620,
        longitude=76.4770,
        status=IncidentStatus.AWAITING_RESPONSE,
    )
    db.add(inc2)
    db.commit()
    db.refresh(inc2)

    contrib2_payload = {
        "incident_id": "INC-HERO-02",
        "contributor_phone": "+91 97777 66666", # Same phone number
        "contribution_type": "EVACUATION_ASSISTANCE",
        "description": "Helped clear tree branches using chainsaw to reopen ambulance lane.",
        "people_assisted": 0,
        "points_awarded": 20,
    }
    res2 = client.post("/api/contributors/contributions", json=contrib2_payload)
    assert res2.status_code == 201
    assert res2.json()["contributor_id"] == contributor_id # Same contributor!

    # Verify cumulative totals
    c_res2 = client.get(f"/api/contributors/{contributor_id}")
    assert c_res2.status_code == 200
    assert c_res2.json()["total_contributions"] == 2
    assert c_res2.json()["total_incidents_helped"] == 2

def test_audit_logs_contain_no_passwords(client, db):
    # Verify audit logs in database
    logs = db.query(AuditLog).all()
    for log in logs:
        # Check details
        if log.details:
            assert "password" not in log.details.lower() or "password_hash" not in log.details.lower()
            assert "argon2" not in log.details.lower()
        # Check meta_data
        if log.meta_data:
            assert "password" not in log.meta_data.lower()
            assert "password_hash" not in log.meta_data.lower()
            assert "secret" not in log.meta_data.lower()
