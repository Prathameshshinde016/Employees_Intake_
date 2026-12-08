import io
from datetime import datetime, timedelta, timezone
import pytest
from fastapi import status
from sqlalchemy.orm import Session

from app.models.application_link import ApplicationLink
from app.models.candidate_application import CandidateApplication
from app.models.candidate_personal import CandidatePersonal


def test_secure_photo_retrieval_success(client):
    """TEST 1: Valid token + existing photo returns image successfully."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    fake_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    files = {"file": ("selfie.png", io.BytesIO(fake_png), "image/png")}
    upload_resp = client.post(f"/api/v1/public/applications/{token}/photo", files=files)
    assert upload_resp.status_code == status.HTTP_200_OK

    # Fetch through secure endpoint
    resp = client.get(f"/api/v1/public/applications/{token}/photo")
    assert resp.status_code == status.HTTP_200_OK
    assert resp.content == fake_png
    assert "image/png" in resp.headers.get("content-type", "")


def test_secure_photo_invalid_token(client):
    """TEST 2: Invalid token returns 404."""
    resp = client.get("/api/v1/public/applications/non_existent_token_9999/photo")
    assert resp.status_code == status.HTTP_404_NOT_FOUND


def test_secure_photo_disabled_token(client, db: Session):
    """TEST 3: Disabled token returns 410."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    fake_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    files = {"file": ("selfie.png", io.BytesIO(fake_png), "image/png")}
    client.post(f"/api/v1/public/applications/{token}/photo", files=files)

    # Disable link
    link = db.query(ApplicationLink).filter_by(token=token).first()
    link.status = "disabled"
    db.commit()

    resp = client.get(f"/api/v1/public/applications/{token}/photo")
    assert resp.status_code == status.HTTP_410_GONE


def test_secure_photo_expired_token(client):
    """TEST 4: Expired token returns 410."""
    past_time = datetime.now(timezone.utc) - timedelta(days=2)
    create_resp = client.post("/api/v1/application-links", json={"expires_at": past_time.isoformat()})
    token = create_resp.json()["token"]

    resp = client.get(f"/api/v1/public/applications/{token}/photo")
    assert resp.status_code == status.HTTP_410_GONE


def test_secure_photo_no_photo_in_application(client):
    """TEST 5: Application with no photo returns 404."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Initialized application, but no photo uploaded yet
    client.get(f"/api/v1/public/applications/{token}")

    resp = client.get(f"/api/v1/public/applications/{token}/photo")
    assert resp.status_code == status.HTTP_404_NOT_FOUND


def test_secure_photo_path_traversal_rejected(client, db: Session):
    """TEST 6: Stored path attempting traversal is rejected safely with 400."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Initialize application
    client.get(f"/api/v1/public/applications/{token}")

    link = db.query(ApplicationLink).filter_by(token=token).first()
    personal = db.query(CandidatePersonal).filter_by(application_id=link.application.id).first()
    if not personal:
        personal = CandidatePersonal(application_id=link.application.id)
        db.add(personal)
    # Inject a path traversal attempt into DB
    personal.profile_photo_path = "/uploads/../../etc/shadow"
    db.commit()

    resp = client.get(f"/api/v1/public/applications/{token}/photo")
    assert resp.status_code == status.HTTP_400_BAD_REQUEST
    assert "invalid file path" in resp.json()["detail"].lower()


def test_direct_uploads_route_disabled(client):
    """TEST 7: Direct /uploads/... route no longer provides unauthenticated static access."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    fake_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    files = {"file": ("selfie.png", io.BytesIO(fake_png), "image/png")}
    upload_resp = client.post(f"/api/v1/public/applications/{token}/photo", files=files)
    assert upload_resp.status_code == status.HTTP_200_OK

    photo_path = upload_resp.json()["profile_photo_path"]
    assert photo_path.startswith("/uploads/")

    # Direct static GET to /uploads/... must return 404 (not mounted)
    direct_resp = client.get(photo_path)
    assert direct_resp.status_code == status.HTTP_404_NOT_FOUND


def test_secure_photo_cache_control_headers(client):
    """TEST 8: Response includes Cache-Control: private, no-store."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    fake_jpg = b"\xff\xd8\xff\xe0\x00\x10JFIF"
    files = {"file": ("photo.jpg", io.BytesIO(fake_jpg), "image/jpeg")}
    upload_resp = client.post(f"/api/v1/public/applications/{token}/photo", files=files)
    assert upload_resp.status_code == status.HTTP_200_OK

    resp = client.get(f"/api/v1/public/applications/{token}/photo")
    assert resp.status_code == status.HTTP_200_OK
    assert resp.headers.get("cache-control") == "private, no-store"


def test_existing_valid_upload_flow_works(client):
    """TEST 9: Existing valid upload flow still works."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    fake_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    files = {"file": ("selfie.png", io.BytesIO(fake_png), "image/png")}
    resp = client.post(f"/api/v1/public/applications/{token}/photo", files=files)
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()
    assert "profile_photo_path" in data
    assert data["message"] == "Photo uploaded successfully"


def test_existing_step_1_data_remains_intact(client):
    """TEST 10: Step 1 data and resume behavior remain intact."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # 1. Update personal details
    client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={
            "full_name": "Anita Verma",
            "date_of_birth": "1995-08-20",
            "gender": "female"
        }
    )

    # 2. Upload photo
    fake_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    files = {"file": ("selfie.png", io.BytesIO(fake_png), "image/png")}
    client.post(f"/api/v1/public/applications/{token}/photo", files=files)

    # 3. Resume / reload application
    app_resp = client.get(f"/api/v1/public/applications/{token}")
    assert app_resp.status_code == status.HTTP_200_OK
    data = app_resp.json()

    assert data["personal"]["full_name"] == "Anita Verma"
    assert data["personal"]["date_of_birth"] == "1995-08-20"
    assert data["personal"]["gender"] == "female"
    assert data["personal"]["profile_photo_path"] is not None
    assert data["personal"]["selfie_verification_status"] == "pending"
