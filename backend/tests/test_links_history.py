import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_create_and_list_links():
    # 1. Create a link with custom title
    create_res = client.post(
        "/api/v1/application-links",
        json={"title": "Pytest Drive - Automated", "is_multi_use": True}
    )
    assert create_res.status_code == 201
    data = create_res.json()
    assert "token" in data
    assert data["title"] == "Pytest Drive - Automated"
    assert data["is_multi_use"] is True
    link_id = data["id"]

    # 2. List links and ensure our created link is in the response
    list_res = client.get("/api/v1/application-links?limit=10")
    assert list_res.status_code == 200
    list_data = list_res.json()
    assert "items" in list_data
    assert list_data["total"] >= 1
    found = any(item["id"] == link_id for item in list_data["items"])
    assert found is True

    # 3. Get submissions for this specific link
    sub_res = client.get(f"/api/v1/application-links/{link_id}")
    assert sub_res.status_code == 200
    sub_data = sub_res.json()
    assert "link" in sub_data
    assert "submissions" in sub_data
    assert sub_data["link"]["id"] == link_id


def test_resolve_session():
    # Create a link
    create_res = client.post(
        "/api/v1/application-links",
        json={"title": "Resolve Session Test", "is_multi_use": True}
    )
    assert create_res.status_code == 201
    token = create_res.json()["token"]

    # Resolve session
    res = client.post(f"/api/v1/application-links/resolve-session/{token}")
    assert res.status_code == 200
    assert "active_token" in res.json()
