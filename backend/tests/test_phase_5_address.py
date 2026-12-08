from datetime import datetime, timedelta, timezone
import pytest
from fastapi import status
from sqlalchemy.orm import Session

from app.models.application_link import ApplicationLink
from app.models.candidate_application import CandidateApplication
from app.models.candidate_address import CandidateAddress
from app.models.candidate_personal import CandidatePersonal


def test_save_valid_present_address(client):
    """TEST 1: Save valid present address."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    address_text = "Flat 402, Sunshine Heights, MG Road, Shivaji Nagar"
    resp = client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={"present_address": address_text}
    )
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()
    assert data["address"]["present_address"] == address_text


def test_save_valid_six_digit_pincode(client):
    """TEST 2: Save valid six-digit PIN."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={"current_pincode": "411001"}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["address"]["current_pincode"] == "411001"


def test_reject_pincode_shorter_than_6_digits(client):
    """TEST 3: Reject PIN shorter than 6 digits with 422."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={"current_pincode": "41100"}
    )
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_reject_pincode_longer_than_6_digits(client):
    """TEST 4: Reject PIN longer than 6 digits with 422."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={"current_pincode": "4110019"}
    )
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_reject_non_numeric_pincode(client):
    """TEST 5: Reject non-numeric PIN with 422."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={"current_pincode": "41100A"}
    )
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_save_city(client):
    """TEST 6: Save city."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={"city": "Pune"}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["address"]["city"] == "Pune"


def test_save_state(client):
    """TEST 7: Save state."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={"state": "Maharashtra"}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["address"]["state"] == "Maharashtra"


def test_save_permanent_same_as_present_true(client):
    """TEST 8: Save permanent_same_as_present = true copies present to permanent."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    present_text = "House 12, Main Street"
    resp = client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={
            "present_address": present_text,
            "permanent_same_as_present": True
        }
    )
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()
    assert data["address"]["permanent_same_as_present"] is True
    assert data["address"]["permanent_address"] == present_text


def test_save_permanent_same_as_present_false(client):
    """TEST 9: Save permanent_same_as_present = false."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={"permanent_same_as_present": False}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["address"]["permanent_same_as_present"] is False


def test_save_permanent_address_when_checkbox_is_false(client):
    """TEST 10: Save permanent address when checkbox is false."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    present = "PG Hostel, Hinjawadi, Pune"
    permanent = "Village Rampur, District Varanasi, UP"

    resp = client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={
            "present_address": present,
            "permanent_same_as_present": False,
            "permanent_address": permanent
        }
    )
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()
    assert data["address"]["permanent_same_as_present"] is False
    assert data["address"]["present_address"] == present
    assert data["address"]["permanent_address"] == permanent


def test_allow_partial_draft_autosave_values(client):
    """TEST 11: Allow partial draft/autosave with empty/null values."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Only present address entered initially
    resp = client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={
            "present_address": "Some street",
            "current_pincode": None,
            "city": None,
            "state": None,
            "permanent_address": None
        }
    )
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()
    assert data["address"]["present_address"] == "Some street"
    assert data["address"]["current_pincode"] is None
    assert data["address"]["city"] is None


def test_load_saved_step_2_data(client):
    """TEST 12: Load saved Step 2 data via GET /api/v1/public/applications/{token}."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={
            "present_address": "Sector 62, Noida",
            "current_pincode": "201309",
            "city": "Noida",
            "state": "Uttar Pradesh",
            "permanent_same_as_present": True
        }
    )

    # Resume/load application
    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code == status.HTTP_200_OK
    addr = resp.json()["address"]
    assert addr["present_address"] == "Sector 62, Noida"
    assert addr["current_pincode"] == "201309"
    assert addr["city"] == "Noida"
    assert addr["state"] == "Uttar Pradesh"
    assert addr["permanent_same_as_present"] is True


def test_invalid_token_returns_404(client):
    """TEST 13: Invalid token returns 404."""
    resp = client.patch(
        "/api/v1/public/applications/invalid_token_xyz/address",
        json={"present_address": "Test"}
    )
    assert resp.status_code == status.HTTP_404_NOT_FOUND


def test_disabled_token_returns_410(client, db: Session):
    """TEST 14: Disabled token returns 410."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    link = db.query(ApplicationLink).filter_by(token=token).first()
    link.status = "disabled"
    db.commit()

    resp = client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={"present_address": "Test"}
    )
    assert resp.status_code == status.HTTP_410_GONE


def test_expired_token_returns_410(client):
    """TEST 15: Expired token returns 410."""
    past_time = datetime.now(timezone.utc) - timedelta(days=2)
    create_resp = client.post("/api/v1/application-links", json={"expires_at": past_time.isoformat()})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={"present_address": "Test"}
    )
    assert resp.status_code == status.HTTP_410_GONE


def test_update_does_not_create_duplicate_applications(client, db: Session):
    """TEST 16: Update does not create duplicate candidate applications or addresses."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    link = db.query(ApplicationLink).filter_by(token=token).first()

    # Repeat updates
    client.patch(f"/api/v1/public/applications/{token}/address", json={"present_address": "Address 1"})
    client.patch(f"/api/v1/public/applications/{token}/address", json={"present_address": "Address 2"})

    db.commit()
    assert db.query(CandidateApplication).filter_by(application_link_id=link.id).count() == 1
    assert db.query(CandidateAddress).filter_by(application_id=link.application.id).count() == 1


def test_existing_step_1_data_remains_intact(client):
    """TEST 17: Existing Step 1 data remains intact when updating Step 2 address."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # 1. Save Step 1
    client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={
            "full_name": "Deepak Kumar",
            "date_of_birth": "1998-05-12",
            "gender": "male"
        }
    )

    # 2. Save Step 2
    client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={
            "present_address": "Plot 101, Electronic City, Bengaluru",
            "current_pincode": "560100",
            "city": "Bengaluru",
            "state": "Karnataka",
            "permanent_same_as_present": True
        }
    )

    # 3. Retrieve application
    app_resp = client.get(f"/api/v1/public/applications/{token}")
    assert app_resp.status_code == status.HTTP_200_OK
    data = app_resp.json()

    # Verify Step 1 is intact
    assert data["personal"]["full_name"] == "Deepak Kumar"
    assert data["personal"]["date_of_birth"] == "1998-05-12"
    assert data["personal"]["gender"] == "male"

    # Verify Step 2 is intact
    assert data["address"]["present_address"] == "Plot 101, Electronic City, Bengaluru"
    assert data["address"]["current_pincode"] == "560100"
    assert data["address"]["city"] == "Bengaluru"
    assert data["address"]["state"] == "Karnataka"
    assert data["address"]["permanent_same_as_present"] is True
