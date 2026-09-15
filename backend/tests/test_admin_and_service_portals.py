import pytest
from app.models.user import User, UserRole
from app.models.agency import Agency, AgencyType, AgencyStatus, VerificationStatus, OperationalStatus
from app.models.responder import Responder, ResponderStatus, ResponderAvailability, ResponderVerification
from app.models.responder_capability import ResponderCapability, CapabilityType
from app.core.security import hash_password, create_access_token, verify_agency_access
from fastapi import HTTPException

def test_admin_view_agencies_with_responder_count(client, db):
    # Setup test agencies
    agy1 = Agency(
        name="Mangaluru Fire & Rescue — DEMO",
        agency_type=AgencyType.FIRE_RESCUE,
        registration_id="TEST-MFR-01",
        latitude=12.9141,
        longitude=74.8560,
        status=AgencyStatus.ACTIVE,
    )
    agy2 = Agency(
        name="CityCare Emergency Hospital — DEMO",
        agency_type=AgencyType.AMBULANCE,
        registration_id="TEST-CCH-02",
        latitude=12.8700,
        longitude=74.8800,
        status=AgencyStatus.ACTIVE,
    )
    db.add_all([agy1, agy2])
    db.commit()

    # Add 2 responders to agy1, 1 to agy2
    r1 = Responder(agency_id=agy1.id, name="Rajesh Rao", role="Fire Captain", latitude=12.9141, longitude=74.8560)
    r2 = Responder(agency_id=agy1.id, name="Vikram Shenoy", role="HazMat Specialist", latitude=12.9141, longitude=74.8560)
    r3 = Responder(agency_id=agy2.id, name="Dr. Ananya", role="Lead Paramedic", latitude=12.8700, longitude=74.8800)
    db.add_all([r1, r2, r3])
    db.commit()

    # Query GET /api/agencies
    res = client.get("/api/agencies")
    assert res.status_code == 200
    agencies = res.json()
    
    mfr_item = next(a for a in agencies if a["registration_id"] == "TEST-MFR-01")
    cch_item = next(a for a in agencies if a["registration_id"] == "TEST-CCH-02")
    
    assert mfr_item["responder_count"] == 2
    assert cch_item["responder_count"] == 1

def test_agency_detail_profile(client, db):
    agy = Agency(
        name="Mangaluru Police Response — DEMO",
        agency_type=AgencyType.POLICE,
        registration_id="TEST-MPR-03",
        latitude=12.8654,
        longitude=74.8426,
        status=AgencyStatus.ACTIVE,
    )
    db.add(agy)
    db.commit()

    r = Responder(
        agency_id=agy.id,
        name="Inspector Suresh",
        role="Police Inspector",
        designation="QRT Lead",
        latitude=12.8654,
        longitude=74.8426
    )
    db.add(r)
    db.commit()

    rc = ResponderCapability(responder_id=r.id, capability=CapabilityType.SECURITY)
    db.add(rc)
    db.commit()

    res = client.get(f"/api/agencies/{agy.id}")
    assert res.status_code == 200
    detail = res.json()
    assert detail["name"] == "Mangaluru Police Response — DEMO"
    assert len(detail["responders"]) == 1
    assert detail["responders"][0]["name"] == "Inspector Suresh"
    assert detail["responders"][0]["designation"] == "QRT Lead"
    assert "operational_activity" in detail

def test_admin_add_service_and_responder(client, db):
    # 1. Add a new service via POST /api/agencies
    new_agency_payload = {
        "name": "Udupi Coastal Patrol — DEMO",
        "agency_type": "SEARCH_RESCUE",
        "registration_id": "AGY-UCP-99",
        "description": "Marine and swift water coastal rescue unit",
        "operating_region": "Udupi Coastal Belt",
        "contact_phone": "+91 820-220099",
        "latitude": 13.3408,
        "longitude": 74.7421,
        "capabilities": ["SEARCH_RESCUE", "FLOOD_RESCUE"]
    }
    create_res = client.post("/api/agencies", json=new_agency_payload)
    assert create_res.status_code == 201
    created_agency = create_res.json()
    agency_id = created_agency["id"]

    # 2. Add a persistent responder under this agency via POST /api/agencies/{id}/responders
    responder_payload = {
        "agency_id": agency_id,
        "name": "Captain Devraj",
        "role": "Marine Rescue Specialist",
        "designation": "Master Diver & Skipper",
        "email": "devraj.marine@resq.ai",
        "password": "SecurePassword@123",
        "phone": "+91 98450 88990",
        "operating_radius_km": 25.0,
        "latitude": 13.3408,
        "longitude": 74.7421,
        "capabilities": ["SEARCH_RESCUE", "FLOOD_RESCUE"]
    }
    resp_res = client.post(f"/api/agencies/{agency_id}/responders", json=responder_payload)
    assert resp_res.status_code == 201
    resp_data = resp_res.json()
    assert resp_data["name"] == "Captain Devraj"
    assert resp_data["user_id"] is not None

    # 3. Verify user account was created with hashed password and agency_id
    user = db.query(User).filter(User.email == "devraj.marine@resq.ai").first()
    assert user is not None
    assert user.agency_id == agency_id
    assert user.password_hash != "SecurePassword@123"

def test_responder_portal_me_endpoint(client, db):
    # Setup agency, user, responder
    agy = Agency(
        name="Mangaluru Fire Station #2",
        agency_type=AgencyType.FIRE_RESCUE,
        registration_id="AGY-FS2-01",
        latitude=12.9141,
        longitude=74.8560
    )
    db.add(agy)
    db.commit()

    pwd_hash = hash_password("RespPass@123")
    user = User(
        name="Manoj Kumar",
        email="manoj.fire@resq.ai",
        password_hash=pwd_hash,
        role=UserRole.RESPONDER,
        agency_id=agy.id,
        is_active=True
    )
    db.add(user)
    db.commit()

    resp = Responder(
        agency_id=agy.id,
        user_id=user.id,
        name="Manoj Kumar",
        role="Firefighter",
        designation="Senior Pump Operator",
        latitude=12.9141,
        longitude=74.8560
    )
    db.add(resp)
    db.commit()

    # Generate JWT token for responder
    token = create_access_token(data={"sub": user.id, "role": user.role.value, "email": user.email, "name": user.name})

    # Call GET /api/responders/me
    headers = {"Authorization": f"Bearer {token}"}
    me_res = client.get("/api/responders/me", headers=headers)
    assert me_res.status_code == 200
    data = me_res.json()
    assert data["name"] == "Manoj Kumar"
    assert data["designation"] == "Senior Pump Operator"
    assert data["agency_name"] == "Mangaluru Fire Station #2"

def test_organization_access_isolation(db):
    # Fire user belongs to agency1
    fire_user = User(
        name="Fire Operator",
        email="fire.op@resq.ai",
        role=UserRole.AGENCY_OPERATOR,
        agency_id="agency-fire-01"
    )
    # Fire user access to fire agency should succeed
    assert verify_agency_access("agency-fire-01", fire_user) is True

    # Fire user access to medical agency should be rejected with HTTP 403
    with pytest.raises(HTTPException) as exc_info:
        verify_agency_access("agency-med-02", fire_user)
    assert exc_info.value.status_code == 403
    assert "Access denied" in exc_info.value.detail

    # Admin access to any agency should succeed
    admin_user = User(name="Admin", email="admin@resq.ai", role=UserRole.ADMIN)
    assert verify_agency_access("agency-med-02", admin_user) is True

def test_unauthenticated_citizen_flow_preserved(client):
    # Citizen reports emergency without any auth header
    emergency_payload = {
        "title": "Flooded road near Central Market",
        "incident_type": "FLOOD",
        "description": "Rising water has cut off road access. 2 cars stranded.",
        "severity": "P2_HIGH",
        "location_name": "Central Market Cross Road",
        "latitude": 12.8710,
        "longitude": 74.8450,
        "source": "SOS",
    }
    res = client.post("/api/incidents", json=emergency_payload)
    assert res.status_code == 201
    data = res.json()
    assert data["reported_by_user_id"] is None
    assert data["reporter_name"] == "Anonymous Citizen"
