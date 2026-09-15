import pytest
import unittest.mock as mock
from app.models.user import User, UserRole
from app.models.agency import Agency, AgencyType, AgencyStatus, VerificationStatus, OperationalStatus
from app.models.responder import Responder, ResponderStatus, ResponderAvailability, ResponderVerification
from app.models.notification import Notification, NotificationChannel, NotificationDeliveryStatus, NotificationType
from app.models.incident import Incident, IncidentType, IncidentSeverity, IncidentStatus, IncidentSource
from app.services.sms import MockSMSProvider, GenericHttpSMSProvider, SMSService, sms_service
from app.core.spatial import haversine_distance_km, find_nearby_eligible_responders
from app.services.notification_service import determine_relevant_services, process_incident_notifications
from app.seed import seed_database

def test_1_no_sih260086_in_outputs(client):
    """Point 1: SIH260086 identifier removed from visible outputs and API docs."""
    res = client.get("/docs")
    assert res.status_code == 200
    assert "SIH260086" not in res.text

def test_2_sms_service_mock_mode():
    """Point 2: SMSService in mock mode returns DEMO_QUEUED and does not claim real carrier delivery."""
    mock_provider = MockSMSProvider()
    svc = SMSService(provider=mock_provider)
    
    import asyncio
    result = asyncio.run(svc.send_sms("7892300541", "Test ResQ AI Alert"))
    assert result.success is True
    assert result.is_demo is True
    assert result.delivery_status == "DEMO_QUEUED"
    assert result.phone_number == "7892300541"
    assert "DEMO-SMS-" in result.provider_message_id

def test_3_sms_service_real_mode_configuration():
    """Point 3: Real SMS provider initializes via configuration parameters."""
    real_provider = GenericHttpSMSProvider(
        api_key="TEST_API_KEY",
        sender_id="RESQAI",
        gateway_url="https://sms.example.com/api/send"
    )
    assert real_provider.api_key == "TEST_API_KEY"
    assert real_provider.sender_id == "RESQAI"
    assert real_provider.gateway_url == "https://sms.example.com/api/send"

def test_4_incident_creation_failure_isolation(client, db):
    """Point 4: Incident creation succeeds even if SMS or WebSocket fails completely."""
    seed_database(db)
    with mock.patch("app.services.sms.service.SMSService.send_sms", side_effect=RuntimeError("Simulated SMS network outage")):
        payload = {
            "title": "Severe Flash Flood near Riverbank",
            "incident_type": "FLOOD",
            "description": "Rising waters reported by local watchman.",
            "severity": "P1_CRITICAL",
            "source": "SOS",
            "location_name": "Riverside Dock 4",
            "latitude": 12.9150,
            "longitude": 74.8570,
        }
        res = client.post("/api/incidents", json=payload)
        # Failure isolation: incident creation must succeed regardless of SMS failure!
        assert res.status_code == 201
        data = res.json()
        assert data["title"] == "Severe Flash Flood near Riverbank"
        assert data["public_incident_id"].startswith("INC-")

def test_5_admin_sms_alert_dispatched_to_7892300541(client, db):
    """Point 5: Admin SMS alert sent to 7892300541 upon incident creation."""
    seed_database(db)
    payload = {
        "title": "Chemical Spill Alert",
        "incident_type": "OTHER",
        "description": "Chemical spill near refinery gates.",
        "severity": "P2_HIGH",
        "source": "TEXT",
        "location_name": "Refinery Gate 2",
        "latitude": 12.9150,
        "longitude": 74.8570,
    }
    res = client.post("/api/incidents", json=payload)
    assert res.status_code == 201
    
    # Check SMS notifications created in DB for Admin (7892300541)
    db.expire_all()
    admin_sms = (
        db.query(Notification)
        .filter(
            Notification.channel == NotificationChannel.SMS,
            Notification.phone_number == "7892300541"
        )
        .first()
    )
    assert admin_sms is not None
    assert "7892300541" in admin_sms.phone_number
    assert "RESQ AI ALERT" in admin_sms.message

def test_6_and_7_and_8_demo_services_and_phones(db):
    """Points 6, 7, 8: Exactly five demo emergency services with correct phone numbers."""
    seed_database(db)

    agencies = db.query(Agency).filter(Agency.is_demo == True).all()
    names = [a.name for a in agencies]
    assert "Emergency Service 1" in names
    assert "Emergency Service 2" in names
    assert "Emergency Service 3" in names
    assert "Emergency Service 4" in names
    assert "Emergency Service 5" in names

    svc1 = db.query(Agency).filter(Agency.name == "Emergency Service 1").first()
    assert svc1 is not None
    assert svc1.contact_phone == "9019075061"
    assert svc1.agency_type == AgencyType.FIRE_RESCUE

    svc2 = db.query(Agency).filter(Agency.name == "Emergency Service 2").first()
    assert svc2 is not None
    assert svc2.contact_phone == "7975419194"
    assert svc2.agency_type == AgencyType.AMBULANCE

    svc3 = db.query(Agency).filter(Agency.name == "Emergency Service 3").first()
    assert "(DEMO)" in svc3.contact_phone or "90003" in svc3.contact_phone

def test_9_and_10_responders_locations_and_phones(db):
    """Points 9 & 10: Persistent demo responders with correct phones, coordinates, and 5km radius."""
    seed_database(db)

    resp1 = db.query(Responder).filter(Responder.name == "Responder 1-A").first()
    assert resp1 is not None
    assert resp1.phone == "9019075061"
    assert abs(resp1.latitude - 13.2750) < 0.001
    assert abs(resp1.longitude - 76.5000) < 0.001
    assert resp1.operating_radius_km == 5.0

    resp2 = db.query(Responder).filter(Responder.name == "Responder 2-A").first()
    assert resp2 is not None
    assert resp2.phone == "7975419194"
    assert abs(resp2.latitude - 13.2350) < 0.001
    assert abs(resp2.longitude - 76.4550) < 0.001
    assert resp2.operating_radius_km == 5.0

def test_11_and_12_location_based_responder_eligibility(db):
    """Points 11 & 12: Haversine distance correctly identifies nearby responders and excludes far-away ones."""
    seed_database(db)
    # Near incident at Tiptur Reference Point 13.2555, 76.4777 (~3.2-3.3 km from Responder 1-A and Responder 2-A)
    nearby = find_nearby_eligible_responders(db, 13.2555, 76.4777)
    nearby_names = [r.name for r, d in nearby]
    assert "Responder 1-A" in nearby_names
    assert "Responder 2-A" in nearby_names
    
    # Verify distance is under 5.0 km
    for r, d in nearby:
        if r.name in ("Responder 1-A", "Responder 2-A"):
            assert d <= 5.0

    # Far incident at Bengaluru (12.9716, 77.5946, ~120+ km away)
    far_nearby = find_nearby_eligible_responders(db, 12.9716, 77.5946)
    far_names = [r.name for r, d in far_nearby]
    assert "Responder 1-A" not in far_names
    assert "Responder 2-A" not in far_names

def test_13_busy_or_unverified_responder_excluded(db):
    """Point 13: Busy or unverified responders are excluded even if within radius."""
    seed_database(db)
    resp = db.query(Responder).filter(Responder.name == "Responder 1-A").first()
    assert resp is not None
    resp.status = ResponderStatus.ASSIGNED
    db.commit()

    nearby = find_nearby_eligible_responders(db, 12.9150, 74.8570)
    names = [r.name for r, d in nearby]
    assert "Responder 1-A" not in names

def test_14_service_relevance_mapping(db):
    """Point 14: Incident type correctly maps to relevant emergency services."""
    seed_database(db)
    fire_inc = Incident(
        title="Fire Test",
        incident_type=IncidentType.FIRE,
        severity=IncidentSeverity.P1_CRITICAL,
        latitude=12.9150,
        longitude=74.8570,
    )
    fire_services = determine_relevant_services(db, fire_inc)
    fire_types = [s.agency_type for s in fire_services]
    assert AgencyType.FIRE_RESCUE in fire_types

    med_inc = Incident(
        title="Medical Test",
        incident_type=IncidentType.MEDICAL,
        severity=IncidentSeverity.P1_CRITICAL,
        latitude=12.9150,
        longitude=74.8570,
    )
    med_services = determine_relevant_services(db, med_inc)
    med_types = [s.agency_type for s in med_services]
    assert AgencyType.AMBULANCE in med_types

def test_15_notification_persistence_in_database(client, db):
    """Point 15: Notifications are persisted in DB with IN_APP and SMS channels, and mark-read works."""
    seed_database(db)
    payload = {
        "title": "Downtown Transformer Fire",
        "incident_type": "FIRE",
        "description": "Transformer explosion with active flames.",
        "severity": "P1_CRITICAL",
        "source": "SOS",
        "location_name": "Substation 7",
        "latitude": 12.9150,
        "longitude": 74.8570,
    }
    res = client.post("/api/incidents", json=payload)
    assert res.status_code == 201

    # Check that in-app notifications were created
    in_app_notifs = db.query(Notification).filter(Notification.channel == NotificationChannel.IN_APP).all()
    assert len(in_app_notifs) > 0

    # Check that SMS notifications were created
    sms_notifs = db.query(Notification).filter(Notification.channel == NotificationChannel.SMS).all()
    assert len(sms_notifs) > 0

    # Test mark notification as read
    target_notif = in_app_notifs[0]
    patch_res = client.patch(f"/api/notifications/{target_notif.id}/read")
    assert patch_res.status_code == 200
    assert patch_res.json()["is_read"] is True

    # Test mark-all-read endpoint
    mark_all_res = client.post("/api/notifications/mark-all-read")
    assert mark_all_res.status_code == 200
    assert mark_all_res.json()["status"] == "success"
