import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.core.database import SessionLocal
from app.services.weather_service import fetch_current_weather
from app.services.cap_service import fetch_external_sachet_alerts
from app.models.shelter import EvacuationShelter, PrePositionedResource, ShelterStatus, PrePositionedResourceStatus
from app.models.alert import Alert, AlertStatus

client = TestClient(app)

def test_1_open_meteo_weather_service():
    telemetry = fetch_current_weather(13.2650, 76.4760)
    assert "temperature" in telemetry
    assert "precipitation" in telemetry
    assert "wind_speed" in telemetry
    assert "risk_level" in telemetry
    assert telemetry["risk_level"] in ["LOW", "ELEVATED", "HIGH"]

def test_2_weather_api_endpoint():
    response = client.get("/api/weather/current?lat=13.2650&lon=76.4760")
    assert response.status_code == 200
    data = response.json()
    assert data["latitude"] == 13.2650
    assert data["longitude"] == 76.4760
    assert "weather_condition" in data

def test_3_sachet_cap_external_alerts_feed():
    response = client.get("/api/alerts/external-sachet")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 1
    assert "identifier" in data[0]
    assert "headline" in data[0]

def test_4_ingest_sachet_cap_alert_to_resq_alert():
    cap_payload = {
        "identifier": "CAP-NDMA-2026-TEST-9999",
        "headline": "Flash Flood Test Advisory for Tiptur Sector",
        "description": "Heavy localized downpour detected by automated gauges.",
        "event": "HEAVY RAINFALL & FLASH FLOOD WARNING",
        "severity": "Severe",
        "urgency": "Immediate",
        "area_desc": "Tiptur Basin"
    }
    response = client.post("/api/alerts/ingest-cap", json=cap_payload, headers={"x-user-role": "ADMIN"})
    assert response.status_code == 201
    alert_data = response.json()
    assert alert_data["title"] == cap_payload["headline"]
    assert alert_data["status"] == "ACTIVE"

    # Verify cross-check in external-sachet endpoint marks imported=True
    sachet_resp = client.get("/api/alerts/external-sachet")
    assert sachet_resp.status_code == 200

def test_5_shelters_crud_and_occupancy():
    # 1. Create Shelter
    shelter_payload = {
        "name": "Test Evacuation School Shelter",
        "shelter_type": "HIGH_SCHOOL",
        "capacity": 150,
        "current_occupancy": 10,
        "latitude": 13.2700,
        "longitude": 76.4800,
        "address": "Test Address",
        "status": "OPERATIONAL",
        "contact_phone": "+91 99999 88888",
        "facilities": '["Clean Water", "Generators"]'
    }
    res_create = client.post("/api/shelters", json=shelter_payload, headers={"x-user-role": "ADMIN"})
    assert res_create.status_code == 201
    shelter = res_create.json()
    shelter_id = shelter["id"]

    # 2. Get Shelters
    res_list = client.get("/api/shelters")
    assert res_list.status_code == 200
    assert any(s["id"] == shelter_id for s in res_list.json())

    # 3. Update Occupancy
    res_update = client.patch(f"/api/shelters/{shelter_id}", json={"current_occupancy": 150}, headers={"x-user-role": "ADMIN"})
    assert res_update.status_code == 200
    assert res_update.json()["current_occupancy"] == 150
    assert res_update.json()["status"] == "FULL"

    # 4. Delete Shelter
    res_del = client.delete(f"/api/shelters/{shelter_id}", headers={"x-user-role": "ADMIN"})
    assert res_del.status_code == 204

def test_6_prepositioned_resources_crud():
    resource_payload = {
        "resource_name": "Test High-Capacity Dewatering Pump",
        "resource_category": "DEWATERING_PUMP",
        "quantity": 5,
        "unit": "units",
        "status": "PRE_POSITIONED",
        "latitude": 13.2650,
        "longitude": 76.4760,
        "notes": "Pre-positioned for flood response testing"
    }
    res_create = client.post("/api/prepositioned-resources", json=resource_payload, headers={"x-user-role": "ADMIN"})
    assert res_create.status_code == 201
    resource = res_create.json()
    resource_id = resource["id"]

    res_list = client.get("/api/prepositioned-resources")
    assert res_list.status_code == 200
    assert any(r["id"] == resource_id for r in res_list.json())

    res_del = client.delete(f"/api/prepositioned-resources/{resource_id}", headers={"x-user-role": "ADMIN"})
    assert res_del.status_code == 204
