def test_create_and_update_assignment(client):
    # First create an incident
    inc_res = client.post("/api/incidents", json={
        "title": "Incident Assignment Test",
        "description": "Test description",
        "severity": "P2_HIGH",
        "source": "TEXT"
    })
    assert inc_res.status_code == 201
    inc_id = inc_res.json()["id"]

    # Create assignment
    payload = {
        "incident_id": inc_id,
        "assignment_type": "PROFESSIONAL",
        "role": "First Aid Support"
    }
    assign_res = client.post("/api/assignments", json=payload)
    assert assign_res.status_code == 201
    assign_data = assign_res.json()
    assert assign_data["status"] == "OFFERED"

    # Update assignment status to ACCEPTED
    assign_id = assign_data["id"]
    patch_res = client.patch(f"/api/assignments/{assign_id}", json={"status": "ACCEPTED"})
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "ACCEPTED"
