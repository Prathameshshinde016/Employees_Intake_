from datetime import datetime, timedelta, timezone
import pytest
from fastapi import status
from sqlalchemy.orm import Session

from app.models.application_link import ApplicationLink
from app.models.candidate_application import CandidateApplication
from app.models.candidate_personal import CandidatePersonal
from app.models.candidate_address import CandidateAddress
from app.models.candidate_document_readiness import CandidateDocumentReadiness


def test_save_pan_true(client):
    """TEST 1: Save PAN = true."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": True}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["document_readiness"]["has_pan_card"] is True


def test_save_pan_false(client):
    """TEST 2: Save PAN = false."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": False}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["document_readiness"]["has_pan_card"] is False


def test_save_pan_null_for_draft(client):
    """TEST 3: Save PAN = null for draft."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # First set true
    client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": True}
    )

    # Revert to null in draft
    resp = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": None}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["document_readiness"]["has_pan_card"] is None


def test_save_bank_true(client):
    """TEST 4: Save bank = true."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_active_bank_account": True}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["document_readiness"]["has_active_bank_account"] is True


def test_save_bank_false(client):
    """TEST 5: Save bank = false."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_active_bank_account": False}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["document_readiness"]["has_active_bank_account"] is False


def test_save_bank_null_for_draft(client):
    """TEST 6: Save bank = null for draft."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # First set true
    client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_active_bank_account": True}
    )

    # Revert to null
    resp = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_active_bank_account": None}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["document_readiness"]["has_active_bank_account"] is None


def test_save_true_true(client):
    """TEST 7: Save true / true."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": True, "has_active_bank_account": True}
    )
    assert resp.status_code == status.HTTP_200_OK
    doc = resp.json()["document_readiness"]
    assert doc["has_pan_card"] is True
    assert doc["has_active_bank_account"] is True


def test_save_true_false(client):
    """TEST 8: Save true / false."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": True, "has_active_bank_account": False}
    )
    assert resp.status_code == status.HTTP_200_OK
    doc = resp.json()["document_readiness"]
    assert doc["has_pan_card"] is True
    assert doc["has_active_bank_account"] is False


def test_save_false_true(client):
    """TEST 9: Save false / true."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": False, "has_active_bank_account": True}
    )
    assert resp.status_code == status.HTTP_200_OK
    doc = resp.json()["document_readiness"]
    assert doc["has_pan_card"] is False
    assert doc["has_active_bank_account"] is True


def test_save_false_false(client):
    """TEST 10: Save false / false."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": False, "has_active_bank_account": False}
    )
    assert resp.status_code == status.HTTP_200_OK
    doc = resp.json()["document_readiness"]
    assert doc["has_pan_card"] is False
    assert doc["has_active_bank_account"] is False


def test_partial_update_does_not_overwrite_other_field(client):
    """TEST 11: Partial update does not overwrite the other field."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Initial state: PAN is True, Bank is False
    client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": True, "has_active_bank_account": False}
    )

    # Partial update: change only bank to True
    resp = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_active_bank_account": True}
    )
    assert resp.status_code == status.HTTP_200_OK
    doc = resp.json()["document_readiness"]
    assert doc["has_pan_card"] is True  # preserved!
    assert doc["has_active_bank_account"] is True

    # Partial update: change only PAN to False
    resp2 = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": False}
    )
    assert resp2.status_code == status.HTTP_200_OK
    doc2 = resp2.json()["document_readiness"]
    assert doc2["has_pan_card"] is False
    assert doc2["has_active_bank_account"] is True  # preserved!


def test_invalid_values_rejected(client):
    """TEST 12: Invalid values rejected with 422."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": "invalid_value"}
    )
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_unanswered_draft_loaded_as_null(client):
    """TEST 13: Unanswered draft can be loaded as NULL."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code == status.HTTP_200_OK
    # When initialized, document_readiness is None or has None fields
    doc = resp.json().get("document_readiness")
    if doc is not None:
        assert doc["has_pan_card"] is None
        assert doc["has_active_bank_account"] is None


def test_saved_true_restored_as_true(client):
    """TEST 14: Saved TRUE is restored as TRUE."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": True, "has_active_bank_account": True}
    )

    # Resume/reload
    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code == status.HTTP_200_OK
    doc = resp.json()["document_readiness"]
    assert doc["has_pan_card"] is True
    assert doc["has_active_bank_account"] is True


def test_saved_false_restored_as_false(client):
    """TEST 15: Saved FALSE is restored as FALSE (never converted to null or true)."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": False, "has_active_bank_account": False}
    )

    # Resume/reload
    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code == status.HTTP_200_OK
    doc = resp.json()["document_readiness"]
    assert doc["has_pan_card"] is False
    assert doc["has_active_bank_account"] is False


def test_invalid_token_returns_404(client):
    """TEST 16: Invalid token returns 404."""
    resp = client.patch(
        "/api/v1/public/applications/invalid_token_xyz/document-readiness",
        json={"has_pan_card": True}
    )
    assert resp.status_code == status.HTTP_404_NOT_FOUND


def test_disabled_token_returns_410(client, db: Session):
    """TEST 17: Disabled token returns 410."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    link = db.query(ApplicationLink).filter_by(token=token).first()
    link.status = "disabled"
    db.commit()

    resp = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": True}
    )
    assert resp.status_code == status.HTTP_410_GONE


def test_expired_token_returns_410(client):
    """TEST 18: Expired token returns 410."""
    past_time = datetime.now(timezone.utc) - timedelta(days=2)
    create_resp = client.post("/api/v1/application-links", json={"expires_at": past_time.isoformat()})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": True}
    )
    assert resp.status_code == status.HTTP_410_GONE


def test_no_duplicate_candidate_application(client, db: Session):
    """TEST 19: No duplicate candidate application created."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    link = db.query(ApplicationLink).filter_by(token=token).first()

    # Repeat updates
    client.patch(f"/api/v1/public/applications/{token}/document-readiness", json={"has_pan_card": True})
    client.patch(f"/api/v1/public/applications/{token}/document-readiness", json={"has_active_bank_account": False})

    db.commit()
    assert db.query(CandidateApplication).filter_by(application_link_id=link.id).count() == 1


def test_no_duplicate_document_readiness_record(client, db: Session):
    """TEST 20: No duplicate document readiness record created."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    link = db.query(ApplicationLink).filter_by(token=token).first()

    # Repeat updates
    client.patch(f"/api/v1/public/applications/{token}/document-readiness", json={"has_pan_card": True})
    client.patch(f"/api/v1/public/applications/{token}/document-readiness", json={"has_active_bank_account": True})

    db.commit()
    assert db.query(CandidateDocumentReadiness).filter_by(application_id=link.application.id).count() == 1


def test_existing_step_1_data_remains_intact(client):
    """TEST 21: Existing Step 1 data remains intact."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # 1. Save Step 1
    client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"full_name": "Kavita Rao", "gender": "female"}
    )

    # 2. Save Step 3
    client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": True, "has_active_bank_account": True}
    )

    # 3. Verify Step 1 is preserved
    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["personal"]["full_name"] == "Kavita Rao"
    assert resp.json()["personal"]["gender"] == "female"
    assert resp.json()["document_readiness"]["has_pan_card"] is True


def test_existing_step_2_data_remains_intact(client):
    """TEST 22: Existing Step 2 data remains intact."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # 1. Save Step 2
    client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={
            "present_address": "123 Park Avenue",
            "current_pincode": "560001",
            "city": "Bengaluru",
            "state": "Karnataka",
            "permanent_same_as_present": True
        }
    )

    # 2. Save Step 3
    client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": False, "has_active_bank_account": True}
    )

    # 3. Verify Step 2 is preserved
    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["address"]["present_address"] == "123 Park Avenue"
    assert resp.json()["address"]["city"] == "Bengaluru"
    assert resp.json()["document_readiness"]["has_pan_card"] is False
    assert resp.json()["document_readiness"]["has_active_bank_account"] is True
