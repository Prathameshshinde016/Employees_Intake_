from datetime import datetime, timedelta, timezone
import pytest
from fastapi import status
from sqlalchemy.orm import Session

from app.models.application_link import ApplicationLink
from app.models.candidate_application import CandidateApplication

SUPPORTED_LANGUAGES = ["en", "hi", "ta", "te", "bn", "mr", "gu", "kn"]


def test_save_all_eight_supported_languages(client):
    """TEST 1: Save each of the 8 supported languages successfully."""
    create_resp = client.post("/api/v1/application-links", json={})
    assert create_resp.status_code == status.HTTP_201_CREATED
    token = create_resp.json()["token"]

    for lang in SUPPORTED_LANGUAGES:
        patch_resp = client.patch(
            f"/api/v1/public/applications/{token}/language",
            json={"language": lang}
        )
        assert patch_resp.status_code == status.HTTP_200_OK
        data = patch_resp.json()
        assert data["valid"] is True
        assert data["selected_language"] == lang
        assert data["current_step"] == 1
        assert data["status"] == "draft"


def test_reject_unsupported_language_codes(client):
    """TEST 2: Reject unsupported language codes with HTTP 422 validation error."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    unsupported_codes = ["fr", "es", "de", "zh", "arabic", "xyz", ""]
    for bad_code in unsupported_codes:
        resp = client.patch(
            f"/api/v1/public/applications/{token}/language",
            json={"language": bad_code}
        )
        assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_patch_language_invalid_token_returns_404(client):
    """TEST 3: Invalid token returns 404."""
    resp = client.patch(
        "/api/v1/public/applications/non_existent_token_9999/language",
        json={"language": "hi"}
    )
    assert resp.status_code == status.HTTP_404_NOT_FOUND
    assert "not found" in resp.json()["detail"].lower()


def test_patch_language_disabled_token_returns_410(client, db: Session):
    """TEST 4: Disabled token returns 410."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Disable link in DB
    link = db.query(ApplicationLink).filter_by(token=token).first()
    link.status = "disabled"
    db.commit()

    resp = client.patch(
        f"/api/v1/public/applications/{token}/language",
        json={"language": "mr"}
    )
    assert resp.status_code == status.HTTP_410_GONE
    assert "no longer active" in resp.json()["detail"].lower()


def test_patch_language_expired_token_returns_410(client, db: Session):
    """TEST 5: Expired token returns 410."""
    past_time = datetime.now(timezone.utc) - timedelta(days=1)
    create_resp = client.post(
        "/api/v1/application-links",
        json={"expires_at": past_time.isoformat()}
    )
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/language",
        json={"language": "gu"}
    )
    assert resp.status_code == status.HTTP_410_GONE
    assert "expired" in resp.json()["detail"].lower()


def test_updating_language_does_not_create_duplicate_application(client, db: Session):
    """TEST 6: Updating language does not create another application."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    link = db.query(ApplicationLink).filter_by(token=token).first()
    initial_apps_count = db.query(CandidateApplication).filter_by(application_link_id=link.id).count()
    assert initial_apps_count == 1

    # Update language multiple times
    client.patch(f"/api/v1/public/applications/{token}/language", json={"language": "ta"})
    client.patch(f"/api/v1/public/applications/{token}/language", json={"language": "te"})
    client.patch(f"/api/v1/public/applications/{token}/language", json={"language": "kn"})

    apps_count_after = db.query(CandidateApplication).filter_by(application_link_id=link.id).count()
    assert apps_count_after == 1


def test_updating_language_preserves_current_step(client):
    """TEST 7: Updating language does not change current_step."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/language",
        json={"language": "bn"}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["current_step"] == 1


def test_updating_language_preserves_draft_status(client):
    """TEST 8: Updating language does not change application status."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/language",
        json={"language": "hi"}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["status"] == "draft"


def test_get_application_returns_saved_language(client):
    """TEST 9: GET application returns the saved selected_language."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Initial get: en
    get_resp_1 = client.get(f"/api/v1/public/applications/{token}")
    assert get_resp_1.status_code == status.HTTP_200_OK
    assert get_resp_1.json()["selected_language"] == "en"

    # Save to Marathi
    patch_resp = client.patch(
        f"/api/v1/public/applications/{token}/language",
        json={"language": "mr"}
    )
    assert patch_resp.status_code == status.HTTP_200_OK

    # Subsequent GET: confirms Marathi is persisted
    get_resp_2 = client.get(f"/api/v1/public/applications/{token}")
    assert get_resp_2.status_code == status.HTTP_200_OK
    assert get_resp_2.json()["selected_language"] == "mr"


def test_repeated_language_updates_idempotency(client):
    """TEST 10: Repeated language updates remain idempotent."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    for _ in range(3):
        resp = client.patch(
            f"/api/v1/public/applications/{token}/language",
            json={"language": "gu"}
        )
        assert resp.status_code == status.HTTP_200_OK
        assert resp.json()["selected_language"] == "gu"

    final_get = client.get(f"/api/v1/public/applications/{token}")
    assert final_get.json()["selected_language"] == "gu"
