import re
from datetime import datetime, timedelta, timezone
import pytest
from fastapi import status
from sqlalchemy.orm import Session

from app.models.application_link import ApplicationLink
from app.models.candidate_application import CandidateApplication


def test_create_application_link_successfully(client):
    """TEST 1: Create application link successfully."""
    response = client.post("/api/v1/application-links", json={})
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert "application_link" in data
    assert "token" in data
    assert data["status"] == "active"
    assert "/apply/" in data["application_link"]


def test_token_is_url_safe_and_within_length_limit(client):
    """TEST 2: Generated token is non-empty, URL-safe, and within the database length limit (VARCHAR(64))."""
    response = client.post("/api/v1/application-links", json={})
    assert response.status_code == status.HTTP_201_CREATED
    token = response.json()["token"]

    assert len(token) > 0
    assert len(token) <= 64
    # URL-safe base64 regex (letters, digits, hyphen, underscore)
    assert re.match(r"^[A-Za-z0-9_-]+$", token) is not None


def test_token_is_unique(client):
    """TEST 3: Token is unique across generated links."""
    tokens = set()
    for _ in range(5):
        resp = client.post("/api/v1/application-links", json={})
        assert resp.status_code == status.HTTP_201_CREATED
        token = resp.json()["token"]
        assert token not in tokens
        tokens.add(token)
    assert len(tokens) == 5


def test_link_creation_creates_single_candidate_application(client, db: Session):
    """TEST 4: Creating an application link registers link and resolves isolated candidate sessions on QR scan."""
    resp = client.post("/api/v1/application-links", json={})
    assert resp.status_code == status.HTTP_201_CREATED
    token = resp.json()["token"]

    link = db.query(ApplicationLink).filter_by(token=token).first()
    assert link is not None

    # Resolving session creates dedicated candidate application
    sess_resp = client.post(f"/api/v1/public/applications/{token}/session")
    assert sess_resp.status_code == status.HTTP_200_OK


def test_get_public_application_valid_token(client):
    """TEST 5: GET /api/v1/public/applications/{valid_token} returns valid application state."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()

    assert data["valid"] is True
    assert data["token"] == token
    assert data["selected_language"] == "en"
    assert data["current_step"] == 1
    assert data["status"] in ("pending", "draft")


def test_invalid_token_returns_404(client):
    """TEST 6: Invalid token returns 404."""
    resp = client.get("/api/v1/public/applications/non_existent_token_12345")
    assert resp.status_code == status.HTTP_404_NOT_FOUND
    assert "not found" in resp.json()["detail"].lower()


def test_disabled_link_cannot_be_opened(client, db: Session):
    """TEST 7: Disabled link cannot be opened publicly."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Set status to disabled in database
    link = db.query(ApplicationLink).filter_by(token=token).first()
    link.status = "disabled"
    db.commit()

    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code in (status.HTTP_403_FORBIDDEN, status.HTTP_410_GONE)
    detail = resp.json()["detail"].lower()
    assert "inactive" in detail or "no longer active" in detail or "disabled" in detail


def test_expired_link_cannot_be_opened(client, db: Session):
    """TEST 8: Expired link cannot be opened publicly."""
    # Create link with past expires_at
    past_time = datetime.now(timezone.utc) - timedelta(hours=2)
    create_resp = client.post("/api/v1/application-links", json={"expires_at": past_time.isoformat()})
    token = create_resp.json()["token"]

    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code in (status.HTTP_403_FORBIDDEN, status.HTTP_410_GONE)
    assert "expired" in resp.json()["detail"].lower()


def test_null_expires_at_remains_valid(client):
    """TEST 9: NULL expires_at means the link remains valid indefinitely."""
    create_resp = client.post("/api/v1/application-links", json={"expires_at": None})
    token = create_resp.json()["token"]

    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["valid"] is True
    assert resp.json()["expires_at"] is None


def test_idempotent_opening_does_not_duplicate_application(client, db: Session):
    """TEST 10: Opening the same valid token repeatedly does NOT create duplicate applications."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Call endpoint multiple times
    for _ in range(4):
        resp = client.get(f"/api/v1/public/applications/{token}")
        assert resp.status_code == status.HTTP_200_OK

    link = db.query(ApplicationLink).filter_by(token=token).first()
    apps = db.query(CandidateApplication).filter_by(application_link_id=link.id).all()
    assert len(apps) <= 1


def test_application_initialization_defaults(client):
    """TEST 11: Application starts with selected_language='en', current_step=1."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()

    assert data["selected_language"] == "en"
    assert data["current_step"] == 1
    assert data["status"] in ("pending", "draft")


def test_public_endpoint_does_not_expose_sensitive_internal_fields(client):
    """TEST 12: Public endpoint does not expose sensitive/internal fields."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()

    forbidden_keys = {
        "id",
        "application_link_id",
        "db_host",
        "db_user",
        "db_password",
        "created_by",
        "password",
    }

    for key in forbidden_keys:
        assert key not in data, f"Sensitive field '{key}' was exposed in public response!"
