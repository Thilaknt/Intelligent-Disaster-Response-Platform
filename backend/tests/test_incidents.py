def test_create_and_get_incident(client):
    payload = {
        "title": "Commercial Building Fire Test",
        "incident_type": "FIRE",
        "description": "Structure fire on 3rd floor with heavy smoke",
        "severity": "P1_CRITICAL",
        "source": "SOS",
        "location_name": "Test Industrial Area",
        "latitude": 13.2680,
        "longitude": 76.4820,
    }
    response = client.post("/api/incidents", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert "public_incident_id" in data
    assert data["public_incident_id"].startswith("INC-2026-")

    # Get incident by public_incident_id
    pub_id = data["public_incident_id"]
    get_res = client.get(f"/api/incidents/{pub_id}")
    assert get_res.status_code == 200
    assert get_res.json()["title"] == "Commercial Building Fire Test"
