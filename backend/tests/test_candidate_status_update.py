import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_update_candidate_status_workflow():
    # 1. Fetch candidates list
    res = client.get("/api/v1/candidates?limit=5")
    assert res.status_code == 200
    data = res.json()
    assert "items" in data
    assert len(data["items"]) > 0

    candidate_id = data["items"][0]["id"]

    # 2. Test status change to accepted
    patch_res = client.patch(f"/api/v1/candidates/{candidate_id}/status", json={"status": "accepted"})
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "accepted"

    # 3. Test status change to callback
    patch_res = client.patch(f"/api/v1/candidates/{candidate_id}/status", json={"status": "callback"})
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "callback"

    # 4. Test status change to rejected
    patch_res = client.patch(f"/api/v1/candidates/{candidate_id}/status", json={"status": "rejected"})
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "rejected"

    # 5. Restore status to submitted
    patch_res = client.patch(f"/api/v1/candidates/{candidate_id}/status", json={"status": "submitted"})
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "submitted"
