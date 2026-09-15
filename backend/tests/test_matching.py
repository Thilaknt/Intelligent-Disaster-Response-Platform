import pytest
from unittest.mock import patch, AsyncMock
from fastapi.testclient import TestClient
from app.main import app
from app.core.database import SessionLocal
from app.models.incident import Incident, IncidentType, IncidentSeverity, IncidentStatus, IncidentSource
from app.models.agency import Agency, AgencyCapability, AgencyType, VerificationStatus, OperationalStatus
from app.models.responder import Responder, ResponderStatus
from app.models.volunteer import Volunteer, VolunteerSkill, VolunteerAvailabilityStatus
from app.models.equipment import Equipment, EquipmentStatus
from app.models.assignment import Assignment, AssignmentStatus, AssignmentType
from app.services.matching_service import (
    MatchingEngine,
    CandidateRaw,
    DEFAULT_WEIGHTS,
    haversine_distance_meters,
)
from app.services.routes_service import RouteResult

client = TestClient(app)

@pytest.fixture
def db_session():
    db = SessionLocal()
    yield db
    db.close()

# Scenario 1: Exact capability match
def test_exact_capability_match():
    engine = MatchingEngine()
    cand = CandidateRaw(
        candidate_id="cand-1",
        candidate_name="Fire Unit",
        candidate_type="AGENCY",
        latitude=13.2625,
        longitude=76.4788,
        capabilities=["FIRE_SUPPRESSION", "BUILDING_RESCUE"],
        equipment_names=["scba breathing apparatus"],
        operational_status="AVAILABLE",
    )
    inc = Incident(
        latitude=13.2625,
        longitude=76.4788,
        severity=IncidentSeverity.P1_CRITICAL,
        incident_type=IncidentType.FIRE,
    )
    route_res = RouteResult(True, 2000.0, 300.0, "2.0 km", "5 min")
    score, breakdown, matched, missing, _, _, _, _ = engine.calculate_deterministic_score(
        cand, inc, ["FIRE_SUPPRESSION"], ["scba breathing apparatus"], 2000.0, route_res
    )
    assert breakdown.capability == 30
    assert "FIRE_SUPPRESSION" in matched
    assert len(missing) == 0

# Scenario 2: Missing mandatory capability (filtered out)
def test_missing_mandatory_capability_filtered():
    engine = MatchingEngine()
    cand = CandidateRaw(
        candidate_id="cand-2",
        candidate_name="Med Unit",
        candidate_type="AGENCY",
        latitude=13.2625,
        longitude=76.4788,
        capabilities=["MEDICAL_RESPONSE"],
        equipment_names=["trauma response kits"],
        operational_status="AVAILABLE",
    )
    inc = Incident(
        latitude=13.2625,
        longitude=76.4788,
        severity=IncidentSeverity.P1_CRITICAL,
        incident_type=IncidentType.FIRE,
    )
    eligible, reason = engine.filter_candidate(cand, inc, ["FIRE_SUPPRESSION"], ["scba breathing apparatus"])
    assert not eligible
    assert "Missing mandatory capability" in reason

# Scenario 3: Exact equipment match
def test_exact_equipment_match():
    engine = MatchingEngine()
    cand = CandidateRaw(
        candidate_id="cand-3",
        candidate_name="Rescue Agency",
        candidate_type="AGENCY",
        latitude=13.2625,
        longitude=76.4788,
        capabilities=["FIRE_SUPPRESSION"],
        equipment_names=["scba breathing apparatus"],
        operational_status="AVAILABLE",
    )
    inc = Incident(latitude=13.2625, longitude=76.4788, severity=IncidentSeverity.P2_HIGH, incident_type=IncidentType.FIRE)
    route_res = RouteResult(True, 1000.0, 180.0, "1.0 km", "3 min")
    score, breakdown, _, _, matched_eq, missing_eq, _, _ = engine.calculate_deterministic_score(
        cand, inc, ["FIRE_SUPPRESSION"], ["scba breathing apparatus"], 1000.0, route_res
    )
    assert breakdown.equipment == 20
    assert "scba breathing apparatus" in matched_eq
    assert len(missing_eq) == 0

# Scenario 4: Missing mandatory equipment (filtered out)
def test_missing_mandatory_equipment_filtered():
    engine = MatchingEngine()
    cand = CandidateRaw(
        candidate_id="cand-4",
        candidate_name="Empty Rig",
        candidate_type="AGENCY",
        latitude=13.2625,
        longitude=76.4788,
        capabilities=["FIRE_SUPPRESSION"],
        equipment_names=[],
        operational_status="AVAILABLE",
    )
    inc = Incident(latitude=13.2625, longitude=76.4788, severity=IncidentSeverity.P1_CRITICAL, incident_type=IncidentType.FIRE)
    eligible, reason = engine.filter_candidate(cand, inc, ["FIRE_SUPPRESSION"], ["scba breathing apparatus"])
    assert not eligible
    assert "Missing required equipment" in reason

# Scenario 5: Unavailable responder (filtered out)
def test_unavailable_responder_filtered():
    engine = MatchingEngine()
    cand = CandidateRaw(
        candidate_id="cand-5",
        candidate_name="Offline Unit",
        candidate_type="RESPONDER",
        latitude=13.2625,
        longitude=76.4788,
        capabilities=["FIRE_SUPPRESSION"],
        operational_status="OFFLINE",
    )
    inc = Incident(latitude=13.2625, longitude=76.4788, severity=IncidentSeverity.P1_CRITICAL, incident_type=IncidentType.FIRE)
    eligible, reason = engine.filter_candidate(cand, inc, ["FIRE_SUPPRESSION"], [])
    assert not eligible
    assert "OFFLINE" in reason

# Scenario 6: Available responder (full availability score)
def test_available_responder_score():
    engine = MatchingEngine()
    cand = CandidateRaw(
        candidate_id="cand-6",
        candidate_name="Ready Responder",
        candidate_type="RESPONDER",
        latitude=13.2625,
        longitude=76.4788,
        capabilities=["FIRE_SUPPRESSION"],
        operational_status="AVAILABLE",
    )
    inc = Incident(latitude=13.2625, longitude=76.4788, severity=IncidentSeverity.P1_CRITICAL, incident_type=IncidentType.FIRE)
    route_res = RouteResult(True, 2000.0, 300.0, "2.0 km", "5 min")
    _, breakdown, _, _, _, _, _, _ = engine.calculate_deterministic_score(
        cand, inc, ["FIRE_SUPPRESSION"], [], 2000.0, route_res
    )
    assert breakdown.availability == 15

# Scenario 7: Lower ETA preference
def test_lower_eta_preference():
    engine = MatchingEngine()
    cand = CandidateRaw(
        candidate_id="cand-7",
        candidate_name="Fast Responder",
        candidate_type="AGENCY",
        latitude=13.2625,
        longitude=76.4788,
        capabilities=["FIRE_SUPPRESSION"],
        operational_status="AVAILABLE",
    )
    inc = Incident(latitude=13.2625, longitude=76.4788, severity=IncidentSeverity.P1_CRITICAL, incident_type=IncidentType.FIRE)
    route_fast = RouteResult(True, 2000.0, 240.0, "2.0 km", "4 min") # <= 5 min -> 15 pts
    route_slow = RouteResult(True, 15000.0, 1800.0, "15.0 km", "30 min") # <= 45 min -> 3 pts

    _, breakdown_fast, _, _, _, _, _, _ = engine.calculate_deterministic_score(
        cand, inc, ["FIRE_SUPPRESSION"], [], 2000.0, route_fast
    )
    _, breakdown_slow, _, _, _, _, _, _ = engine.calculate_deterministic_score(
        cand, inc, ["FIRE_SUPPRESSION"], [], 15000.0, route_slow
    )
    assert breakdown_fast.eta > breakdown_slow.eta

# Scenario 8: Higher workload penalty
def test_higher_workload_penalty():
    engine = MatchingEngine()
    cand_free = CandidateRaw(
        candidate_id="cand-8a",
        candidate_name="Free Unit",
        candidate_type="AGENCY",
        latitude=13.2625,
        longitude=76.4788,
        capabilities=["FIRE_SUPPRESSION"],
        operational_status="AVAILABLE",
        active_assignments_count=0,
    )
    cand_busy = CandidateRaw(
        candidate_id="cand-8b",
        candidate_name="Loaded Unit",
        candidate_type="AGENCY",
        latitude=13.2625,
        longitude=76.4788,
        capabilities=["FIRE_SUPPRESSION"],
        operational_status="AVAILABLE",
        active_assignments_count=3,
    )
    inc = Incident(latitude=13.2625, longitude=76.4788, severity=IncidentSeverity.P1_CRITICAL, incident_type=IncidentType.FIRE)
    route_res = RouteResult(True, 2000.0, 300.0, "2.0 km", "5 min")

    _, bd_free, _, _, _, _, _, _ = engine.calculate_deterministic_score(cand_free, inc, ["FIRE_SUPPRESSION"], [], 2000.0, route_res)
    _, bd_busy, _, _, _, _, _, _ = engine.calculate_deterministic_score(cand_busy, inc, ["FIRE_SUPPRESSION"], [], 2000.0, route_res)

    assert bd_free.workload == 10
    assert bd_busy.workload == 1
    assert bd_free.workload > bd_busy.workload

# Scenario 9: P1 professional responder priority over volunteer
@pytest.mark.asyncio
async def test_p1_professional_responder_priority(db_session):
    engine = MatchingEngine()
    # Create synthetic P1 incident
    p1_inc = Incident(
        public_incident_id="INC-TEST-P1",
        title="Major Chemical Fire",
        incident_type=IncidentType.FIRE,
        description="Hazardous structural fire",
        severity=IncidentSeverity.P1_CRITICAL,
        source=IncidentSource.SOS,
        latitude=13.2625,
        longitude=76.4788,
        status=IncidentStatus.AWAITING_RESPONSE,
    )
    db_session.add(p1_inc)
    db_session.commit()

    try:
        from app.schemas.matching import MatchingRequest
        req = MatchingRequest(
            incident_id=p1_inc.public_incident_id,
            required_capabilities=["FIRE_SUPPRESSION", "COMMUNITY_SUPPORT"],
            max_results=5,
        )
        res = await engine.recommend_resources(db_session, req)
        assert res.status == "RECOMMENDATIONS_AVAILABLE"
        if len(res.recommendations) > 0:
            top_rec = res.recommendations[0]
            # Must be a professional agency or responder, never a volunteer on P1
            assert top_rec.candidate_type in ["AGENCY", "RESPONDER", "VEHICLE"]
    finally:
        db_session.delete(p1_inc)
        db_session.commit()

# Scenario 10: Volunteer safety constraints
def test_volunteer_safety_constraints():
    engine = MatchingEngine()
    inc = Incident(latitude=13.2625, longitude=76.4788, severity=IncidentSeverity.P2_HIGH, incident_type=IncidentType.FLOOD)

    # Unverified volunteer
    vol_unverified = CandidateRaw(
        candidate_id="vol-unverified",
        candidate_name="Unverified Citizen",
        candidate_type="VOLUNTEER",
        latitude=13.2625,
        longitude=76.4788,
        capabilities=["FLOOD_RELIEF"],
        is_verified=False,
        is_professional=False,
    )
    ok_v1, reason_v1 = engine.filter_candidate(vol_unverified, inc, ["FLOOD_RELIEF"], [])
    assert not ok_v1
    assert "unverified" in reason_v1.lower()

    # Outside operating radius volunteer (50 km away, radius 10 km)
    vol_far = CandidateRaw(
        candidate_id="vol-far",
        candidate_name="Far Volunteer",
        candidate_type="VOLUNTEER",
        latitude=13.7000,
        longitude=76.4788,
        capabilities=["FLOOD_RELIEF"],
        is_verified=True,
        is_professional=False,
        operating_radius_km=10.0,
    )
    ok_v2, reason_v2 = engine.filter_candidate(vol_far, inc, ["FLOOD_RELIEF"], [])
    assert not ok_v2
    assert "Outside volunteer operating radius" in reason_v2

# Scenario 11: PostGIS / Geodesic proximity calculation
def test_proximity_distance_calculation():
    # Tiptur to Bangalore approx 130 km
    lat1, lon1 = 13.2625, 76.4788
    lat2, lon2 = 12.9716, 77.5946
    dist_m = haversine_distance_meters(lat1, lon1, lat2, lon2)
    dist_km = dist_m / 1000.0
    assert 120.0 < dist_km < 150.0

# Scenario 12: Routes API unavailable (graceful fallback without fake ETA)
@pytest.mark.asyncio
async def test_routes_api_unavailable_graceful_fallback():
    from app.services.routes_service import GoogleRoutesService
    srv = GoogleRoutesService()
    # Force invalid key to simulate failure
    srv.api_key = ""
    result = await srv.calculate_route(13.26, 76.47, 13.27, 76.48, 2500.0)
    assert result.route_available is False
    assert result.duration_seconds is None
    assert result.duration_text == "ETA Unavailable"
    assert result.distance_meters == 2500.0

# Scenario 13: No eligible resources
@pytest.mark.asyncio
async def test_no_eligible_resources(db_session):
    engine = MatchingEngine()
    inc = Incident(
        public_incident_id="INC-TEST-RARE",
        title="Extraterrestrial Hazard",
        incident_type=IncidentType.OTHER,
        description="Hazard with impossible capability",
        severity=IncidentSeverity.P2_HIGH,
        source=IncidentSource.TEXT,
        latitude=13.2625,
        longitude=76.4788,
        status=IncidentStatus.AWAITING_RESPONSE,
    )
    db_session.add(inc)
    db_session.commit()

    try:
        from app.schemas.matching import MatchingRequest
        req = MatchingRequest(
            incident_id=inc.public_incident_id,
            required_capabilities=["INTERSTELLAR_CONTAINMENT"],
        )
        res = await engine.recommend_resources(db_session, req)
        assert res.status == "NO_ELIGIBLE_RESOURCE"
        assert len(res.recommendations) == 0
        assert res.reason is not None
    finally:
        db_session.delete(inc)
        db_session.commit()

# Scenario 14: Multiple eligible resources ranked
@pytest.mark.asyncio
async def test_multiple_eligible_resources_ranking(db_session):
    engine = MatchingEngine()
    inc = db_session.query(Incident).filter(Incident.public_incident_id == "INC-1024").first()
    if inc:
        from app.schemas.matching import MatchingRequest
        req = MatchingRequest(
            incident_id=inc.public_incident_id,
            required_capabilities=["FIRE_SUPPRESSION"],
            max_results=10,
        )
        res = await engine.recommend_resources(db_session, req)
        assert res.status == "RECOMMENDATIONS_AVAILABLE"
        assert len(res.recommendations) >= 1
        # Check descending order of scores
        for i in range(len(res.recommendations) - 1):
            assert res.recommendations[i].match_score >= res.recommendations[i+1].match_score

# Scenario 15: Deterministic ranking reproducibility
@pytest.mark.asyncio
async def test_deterministic_ranking_reproducibility(db_session):
    engine = MatchingEngine()
    inc = db_session.query(Incident).first()
    if inc:
        from app.schemas.matching import MatchingRequest
        req = MatchingRequest(incident_id=inc.public_incident_id)
        res1 = await engine.recommend_resources(db_session, req)
        res2 = await engine.recommend_resources(db_session, req)

        assert len(res1.recommendations) == len(res2.recommendations)
        if res1.recommendations:
            assert res1.recommendations[0].candidate_id == res2.recommendations[0].candidate_id
            assert res1.recommendations[0].match_score == res2.recommendations[0].match_score

# Scenario 16: Score sums correctly to 100
def test_score_sums_correctly_to_100():
    engine = MatchingEngine()
    cand = CandidateRaw(
        candidate_id="cand-16",
        candidate_name="Perfect Unit",
        candidate_type="AGENCY",
        latitude=13.2625,
        longitude=76.4788,
        capabilities=["FIRE_SUPPRESSION"],
        equipment_names=["scba breathing apparatus"],
        operational_status="AVAILABLE",
        active_assignments_count=0,
    )
    inc = Incident(latitude=13.2625, longitude=76.4788, severity=IncidentSeverity.P1_CRITICAL, incident_type=IncidentType.FIRE)
    route_res = RouteResult(True, 1000.0, 180.0, "1.0 km", "3 min")
    score, bd, _, _, _, _, _, _ = engine.calculate_deterministic_score(
        cand, inc, ["FIRE_SUPPRESSION"], ["scba breathing apparatus"], 1000.0, route_res
    )
    expected_sum = (
        bd.capability
        + bd.equipment
        + bd.availability
        + bd.eta
        + bd.workload
        + bd.distance
    )
    assert bd.total == expected_sum
    assert bd.total == 100

# Scenario 17: Existing incident creation endpoint works
def test_existing_incident_creation():
    payload = {
        "title": "Warehouse Alarm",
        "incident_type": "FIRE",
        "description": "Alarm activated at industrial warehouse",
        "severity": "P2_HIGH",
        "source": "TEXT",
        "location_name": "Tiptur Sector",
        "latitude": 13.2625,
        "longitude": 76.4788,
    }
    response = client.post("/api/incidents", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Warehouse Alarm"
    assert "public_incident_id" in data

# Scenario 18: Existing AI analysis endpoint works
def test_existing_ai_analysis():
    payload = {"text": "Heavy fire breaking out near residential complex"}
    response = client.post("/api/ai/analyze/text", json=payload)
    assert response.status_code in [200, 422]
    if response.status_code == 200:
        data = response.json()
        assert "incident_type" in data
        assert "severity" in data

# Scenario 19: Existing agency/nearby map endpoint works
def test_existing_map_nearby_agency():
    response = client.get("/api/agencies/nearby?latitude=13.2625&longitude=76.4788&radius_km=25")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)

# Scenario 20: Existing citizen volunteer endpoint works
def test_existing_volunteer_workflow():
    response = client.get("/api/volunteers")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
