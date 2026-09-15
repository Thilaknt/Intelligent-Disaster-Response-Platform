def test_create_and_list_agency(client):
    payload = {
        "name": "Test Rescue Station",
        "agency_type": "FIRE_RESCUE",
        "registration_id": "REG-TEST-001",
        "operating_region": "Test Sector",
        "contact_phone": "+91 90000-00000",
        "latitude": 13.2625,
        "longitude": 76.4788,
        "capabilities": ["FIRE_SUPPRESSION", "EVACUATION"]
    }
    response = client.post("/api/agencies", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Rescue Station"
    assert data["registration_id"] == "REG-TEST-001"

    # List agencies
    list_res = client.get("/api/agencies")
    assert list_res.status_code == 200
    assert len(list_res.json()) >= 1

def test_nearby_agency_spatial_query(client):
    query_res = client.get("/api/agencies/nearby?latitude=13.2625&longitude=76.4788&radius_km=10.0")
    assert query_res.status_code == 200
    assert isinstance(query_res.json(), list)
