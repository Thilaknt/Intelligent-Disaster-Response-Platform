import uuid

def test_create_and_update_volunteer(client):
    vcode = f"V-TEST-{uuid.uuid4().hex[:6]}"
    payload = {
        "name": "Test Volunteer Ananya",
        "volunteer_code": vcode,
        "phone": "+91 90000-11111",
        "email": f"test.ananya.{uuid.uuid4().hex[:6]}@resqmesh.org",
        "skills": ["First Aid", "Flood Relief"]
    }
    response = client.post("/api/volunteers", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["volunteer_code"] == vcode
    assert data["availability_status"] == "AVAILABLE"

    # Update availability
    vol_id = data["id"]
    patch_res = client.patch(f"/api/volunteers/{vol_id}", json={"availability_status": "UNAVAILABLE"})
    assert patch_res.status_code == 200
    assert patch_res.json()["availability_status"] == "UNAVAILABLE"
