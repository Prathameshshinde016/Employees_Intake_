import io
from datetime import date, datetime, timedelta, timezone
import pytest
from fastapi import status
from sqlalchemy.orm import Session

from app.models.application_link import ApplicationLink
from app.models.candidate_application import CandidateApplication
from app.models.candidate_personal import CandidatePersonal


def test_save_valid_full_name(client):
    """TEST 1: Save valid full name."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"full_name": "  Rohan Sharma  "}
    )
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()
    assert data["personal"]["full_name"] == "Rohan Sharma"


def test_save_valid_date_of_birth(client):
    """TEST 2: Save valid date of birth (older than 18)."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    valid_dob = "2000-01-15"
    resp = client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"date_of_birth": valid_dob}
    )
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()
    assert data["personal"]["date_of_birth"] == valid_dob


def test_reject_future_dob(client):
    """TEST 3: Reject future DOB."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    future_dob = (date.today() + timedelta(days=10)).isoformat()
    resp = client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"date_of_birth": future_dob}
    )
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_reject_candidate_younger_than_18(client):
    """TEST 4: Reject candidate younger than 18."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    young_dob = (date.today() - timedelta(days=16 * 365)).isoformat()
    resp = client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"date_of_birth": young_dob}
    )
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_save_each_valid_gender(client):
    """TEST 5: Save each valid gender (male, female, other)."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    for g in ["male", "female", "other"]:
        resp = client.patch(
            f"/api/v1/public/applications/{token}/personal",
            json={"gender": g}
        )
        assert resp.status_code == status.HTTP_200_OK
        assert resp.json()["personal"]["gender"] == g


def test_reject_invalid_gender(client):
    """TEST 6: Reject invalid gender."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"gender": "invalid_gender_value"}
    )
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_save_partial_draft_with_null_fullname(client):
    """TEST 7: Save partial draft with NULL/empty full name where draft behavior allows it."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Save with empty string -> should clean to None
    resp = client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"full_name": "   ", "gender": "male"}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["personal"]["full_name"] is None
    assert resp.json()["personal"]["gender"] == "male"


def test_load_saved_step1_data(client):
    """TEST 8: Load saved Step 1 data via GET."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Save Step 1 data
    client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"full_name": "Priya Patel", "date_of_birth": "1998-07-22", "gender": "female"}
    )

    # Get application state
    get_resp = client.get(f"/api/v1/public/applications/{token}")
    assert get_resp.status_code == status.HTTP_200_OK
    data = get_resp.json()
    assert data["personal"]["full_name"] == "Priya Patel"
    assert data["personal"]["date_of_birth"] == "1998-07-22"
    assert data["personal"]["gender"] == "female"


def test_personal_invalid_token_returns_404(client):
    """TEST 9: Invalid token returns 404."""
    resp = client.patch(
        "/api/v1/public/applications/invalid_token_9999/personal",
        json={"full_name": "Test"}
    )
    assert resp.status_code == status.HTTP_404_NOT_FOUND


def test_personal_disabled_token_returns_410(client, db: Session):
    """TEST 10: Disabled token returns 410."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    link = db.query(ApplicationLink).filter_by(token=token).first()
    link.status = "disabled"
    db.commit()

    resp = client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"full_name": "Test"}
    )
    assert resp.status_code == status.HTTP_410_GONE


def test_personal_expired_token_returns_410(client, db: Session):
    """TEST 11: Expired token returns 410."""
    past_time = datetime.now(timezone.utc) - timedelta(days=2)
    create_resp = client.post("/api/v1/application-links", json={"expires_at": past_time.isoformat()})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"full_name": "Test"}
    )
    assert resp.status_code == status.HTTP_410_GONE


def test_update_personal_does_not_duplicate_application(client, db: Session):
    """TEST 12: Successful update does not create duplicate application records."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    link = db.query(ApplicationLink).filter_by(token=token).first()
    assert db.query(CandidateApplication).filter_by(application_link_id=link.id).count() == 1

    # Multiple personal updates
    client.patch(f"/api/v1/public/applications/{token}/personal", json={"full_name": "Name 1"})
    client.patch(f"/api/v1/public/applications/{token}/personal", json={"full_name": "Name 2"})

    db.commit()
    assert db.query(CandidateApplication).filter_by(application_link_id=link.id).count() == 1
    assert db.query(CandidatePersonal).filter_by(application_id=link.application.id).count() == 1


def test_profile_photo_upload_valid_image(client):
    """TEST 13: Profile photo upload accepts valid image."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # 1x1 fake PNG binary
    fake_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    files = {"file": ("test_selfie.png", io.BytesIO(fake_png), "image/png")}

    resp = client.post(f"/api/v1/public/applications/{token}/photo", files=files)
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()
    assert "profile_photo_path" in data
    assert data["profile_photo_path"].startswith("/uploads/selfie_")
    assert data["profile_photo_path"].endswith(".png")


def test_profile_photo_upload_invalid_file_type(client):
    """TEST 14: Invalid file type is rejected."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    files = {"file": ("malicious.txt", io.BytesIO(b"Hello world"), "text/plain")}
    resp = client.post(f"/api/v1/public/applications/{token}/photo", files=files)
    assert resp.status_code == status.HTTP_400_BAD_REQUEST
    assert "invalid file type" in resp.json()["detail"].lower()


def test_profile_photo_upload_oversized_file(client):
    """TEST 15: Oversized file is rejected according to configured limit."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # 6MB dummy data (> 5MB limit)
    oversized = b"0" * (6 * 1024 * 1024)
    files = {"file": ("giant.jpg", io.BytesIO(oversized), "image/jpeg")}

    resp = client.post(f"/api/v1/public/applications/{token}/photo", files=files)
    assert resp.status_code == status.HTTP_400_BAD_REQUEST
    assert "exceeds" in resp.json()["detail"].lower()


def test_stored_filename_is_server_generated_and_safe(client):
    """TEST 16: Stored filename is server-generated and safe against path traversal."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Malicious attempt with path traversal in filename
    fake_jpg = b"\xff\xd8\xff\xe0\x00\x10JFIF"
    files = {"file": ("../../etc/passwd.jpg", io.BytesIO(fake_jpg), "image/jpeg")}

    resp = client.post(f"/api/v1/public/applications/{token}/photo", files=files)
    assert resp.status_code == status.HTTP_200_OK
    path = resp.json()["profile_photo_path"]

    # Stored filename must NEVER include original filename or traversal dots
    assert "passwd" not in path
    assert ".." not in path
    assert path.startswith("/uploads/selfie_")


def test_save_valid_mobile_number(client):
    """TEST 17: Save valid 10-digit mobile number with +91 normalization."""
    import secrets
    unique_mobile = f"98{secrets.randbelow(90000000) + 10000000}"
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"mobile_number": f"+91 {unique_mobile[:5]}-{unique_mobile[5:]}"}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["personal"]["mobile_number"] == unique_mobile


def test_reject_invalid_mobile_number(client):
    """TEST 18: Reject invalid mobile number (non-digits or wrong length)."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"mobile_number": "12345"}
    )
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_reject_duplicate_mobile_number(client):
    """TEST 19: Reject duplicate mobile number across different applications with HTTP 409 Conflict."""
    import secrets
    unique_mobile = f"99{secrets.randbelow(90000000) + 10000000}"

    # First candidate saves mobile
    resp1 = client.post("/api/v1/application-links", json={})
    token1 = resp1.json()["token"]
    save1 = client.patch(
        f"/api/v1/public/applications/{token1}/personal",
        json={"full_name": "Candidate A", "mobile_number": unique_mobile}
    )
    assert save1.status_code == status.HTTP_200_OK

    # Second candidate attempts same mobile
    resp2 = client.post("/api/v1/application-links", json={})
    token2 = resp2.json()["token"]
    save2 = client.patch(
        f"/api/v1/public/applications/{token2}/personal",
        json={"full_name": "Candidate B", "mobile_number": unique_mobile}
    )
    assert save2.status_code == status.HTTP_409_CONFLICT
    assert "already registered" in save2.json()["detail"].lower()

    # Same candidate can re-save / update without conflict
    save_same = client.patch(
        f"/api/v1/public/applications/{token1}/personal",
        json={"full_name": "Candidate A Updated", "mobile_number": unique_mobile}
    )
    assert save_same.status_code == status.HTTP_200_OK
