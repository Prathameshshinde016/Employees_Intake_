import io
from datetime import datetime, timedelta, timezone, date
import pytest
from fastapi import status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models.application_link import ApplicationLink
from app.models.candidate_application import CandidateApplication
from app.models.candidate_personal import CandidatePersonal
from app.models.candidate_address import CandidateAddress
from app.models.candidate_document_readiness import CandidateDocumentReadiness
from app.models.candidate_job_preference import CandidateJobPreference


FAKE_PNG = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"


def setup_valid_application(client, token: str, mobile_number: str = None):
    """Helper to populate valid data for steps 1-4."""
    import secrets
    if not mobile_number:
        mobile_number = f"98{secrets.randbelow(90000000) + 10000000}"
    # Step 1: Personal Identity
    client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"full_name": "Ramesh Kumar", "mobile_number": mobile_number, "date_of_birth": "1995-05-15", "gender": "male"}
    )
    # Profile photo
    files = {"file": ("selfie.png", io.BytesIO(FAKE_PNG), "image/png")}
    client.post(f"/api/v1/public/applications/{token}/photo", files=files)

    # Step 2: Address
    client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={
            "present_address": "123 Main St, Shivaji Nagar",
            "current_pincode": "411005",
            "city": "Pune",
            "state": "Maharashtra",
            "permanent_same_as_present": True
        }
    )

    # Step 3: Document Readiness
    client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": True, "has_active_bank_account": True}
    )

    # Step 4: Job Preferences
    client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["SECURITY_GUARD", "DRIVER"]}
    )


def test_review_data_loads_correctly(client):
    """TEST 1: Review data loads correctly from GET /api/v1/public/applications/{token}."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()

    assert data["valid"] is True
    assert data["status"] == "draft"
    assert data["personal"]["full_name"] == "Ramesh Kumar"
    assert data["personal"]["date_of_birth"] == "1995-05-15"
    assert data["personal"]["gender"] == "male"
    assert data["personal"]["profile_photo_path"] is not None
    assert data["address"]["present_address"] == "123 Main St, Shivaji Nagar"
    assert data["address"]["current_pincode"] == "411005"
    assert data["address"]["city"] == "Pune"
    assert data["address"]["state"] == "Maharashtra"
    assert data["document_readiness"]["has_pan_card"] is True
    assert data["document_readiness"]["has_active_bank_account"] is True
    assert set(data["job_preferences"]) == {"SECURITY_GUARD", "DRIVER"}


def test_draft_application_submits_successfully(client):
    """TEST 2: Draft application can submit successfully."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    resp = client.post(f"/api/v1/public/applications/{token}/submit")
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()
    assert data["valid"] is True
    assert data["status"] == "submitted"
    assert data["reference_number"].startswith("APP-")
    assert data["submitted_at"] is not None


def test_successful_submit_sets_status_submitted(client, db: Session):
    """TEST 3: Successful submit sets status = 'submitted' in database."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    client.post(f"/api/v1/public/applications/{token}/submit")

    link = db.query(ApplicationLink).filter_by(token=token).first()
    app = db.query(CandidateApplication).filter_by(application_link_id=link.id).first()
    assert app.status == "submitted"


def test_successful_submit_sets_submitted_at(client, db: Session):
    """TEST 4: Successful submit sets submitted_at in database."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    client.post(f"/api/v1/public/applications/{token}/submit")

    link = db.query(ApplicationLink).filter_by(token=token).first()
    app = db.query(CandidateApplication).filter_by(application_link_id=link.id).first()
    assert app.submitted_at is not None
    assert isinstance(app.submitted_at, datetime)


def test_reference_number_generated_and_format(client):
    """TEST 5: Reference number is generated with format APP-XXXXXXXX."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    resp = client.post(f"/api/v1/public/applications/{token}/submit")
    data = resp.json()
    ref = data["reference_number"]
    assert ref.startswith("APP-")
    assert len(ref) == 12  # "APP-" (4) + 8 hex chars = 12


def test_reference_number_persisted(client, db: Session):
    """TEST 6: Reference number is persisted in database."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    resp = client.post(f"/api/v1/public/applications/{token}/submit")
    ref = resp.json()["reference_number"]

    link = db.query(ApplicationLink).filter_by(token=token).first()
    app = db.query(CandidateApplication).filter_by(application_link_id=link.id).first()
    assert app.reference_number == ref


def test_reference_number_remains_same_after_reload(client):
    """TEST 7: Reference number remains the same when reloading public application."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    resp1 = client.post(f"/api/v1/public/applications/{token}/submit")
    ref1 = resp1.json()["reference_number"]

    resp2 = client.get(f"/api/v1/public/applications/{token}")
    assert resp2.status_code == status.HTTP_200_OK
    assert resp2.json()["reference_number"] == ref1
    assert resp2.json()["status"] == "submitted"


def test_invalid_step_1_data_blocks_submission(client):
    """TEST 8: Incomplete Step 1 data blocks submission (missing name/photo/dob)."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    # No Step 1 data filled

    resp = client.post(f"/api/v1/public/applications/{token}/submit")
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
    data = resp.json()
    assert "errors" in data["detail"]
    assert "step_1" in data["detail"]["errors"]


def test_invalid_step_2_data_blocks_submission(client):
    """TEST 9: Incomplete Step 2 data blocks submission."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Fill step 1 only
    client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"full_name": "Ramesh Kumar", "date_of_birth": "1995-05-15", "gender": "male"}
    )
    files = {"file": ("selfie.png", io.BytesIO(FAKE_PNG), "image/png")}
    client.post(f"/api/v1/public/applications/{token}/photo", files=files)

    resp = client.post(f"/api/v1/public/applications/{token}/submit")
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
    assert "step_2" in resp.json()["detail"]["errors"]


def test_null_pan_blocks_submission(client):
    """TEST 10: NULL PAN blocks submission."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    # Set PAN to None / unanswered
    client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": None, "has_active_bank_account": True}
    )

    resp = client.post(f"/api/v1/public/applications/{token}/submit")
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
    assert "step_3" in resp.json()["detail"]["errors"]


def test_null_bank_account_blocks_submission(client):
    """TEST 11: NULL bank-answer blocks submission."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    # Set bank to None / unanswered
    client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": True, "has_active_bank_account": None}
    )

    resp = client.post(f"/api/v1/public/applications/{token}/submit")
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
    assert "step_3" in resp.json()["detail"]["errors"]


def test_empty_job_preferences_blocks_submission(client):
    """TEST 12: Empty job preferences blocks submission."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    # Clear job preferences
    client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": []}
    )

    resp = client.post(f"/api/v1/public/applications/{token}/submit")
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
    assert "step_4" in resp.json()["detail"]["errors"]


def test_invalid_job_role_blocks_submission(client, db: Session):
    """TEST 13: Invalid job role in database blocks submission."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    # Insert an invalid role directly into DB
    link = db.query(ApplicationLink).filter_by(token=token).first()
    app = db.query(CandidateApplication).filter_by(application_link_id=link.id).first()
    db.query(CandidateJobPreference).filter_by(application_id=app.id).delete()
    db.add(CandidateJobPreference(application_id=app.id, job_role="INVALID_ROLE_XYZ"))
    db.commit()

    resp = client.post(f"/api/v1/public/applications/{token}/submit")
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
    assert "step_4" in resp.json()["detail"]["errors"]


def test_submit_invalid_token_returns_404(client):
    """TEST 14: Non-existent / invalid token returns 404."""
    resp = client.post("/api/v1/public/applications/invalid_token_9999/submit")
    assert resp.status_code == status.HTTP_404_NOT_FOUND


def test_submit_disabled_token_returns_410(client, db: Session):
    """TEST 15: Disabled token returns 410."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    link = db.query(ApplicationLink).filter_by(token=token).first()
    link.status = "disabled"
    db.commit()

    resp = client.post(f"/api/v1/public/applications/{token}/submit")
    assert resp.status_code == status.HTTP_410_GONE


def test_submit_expired_token_returns_410(client, db: Session):
    """TEST 16: Expired token returns 410."""
    past = datetime.now(timezone.utc) - timedelta(hours=1)
    create_resp = client.post("/api/v1/application-links", json={"expires_at": past.isoformat()})
    token = create_resp.json()["token"]

    resp = client.post(f"/api/v1/public/applications/{token}/submit")
    assert resp.status_code == status.HTTP_410_GONE


def test_submitted_cannot_modify_personal(client):
    """TEST 17: Submitted application cannot be modified through personal endpoint."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)
    client.post(f"/api/v1/public/applications/{token}/submit")

    resp = client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"full_name": "New Name"}
    )
    assert resp.status_code == status.HTTP_409_CONFLICT
    assert "already been submitted" in resp.json()["detail"]


def test_submitted_cannot_modify_address(client):
    """TEST 18: Submitted application cannot be modified through address endpoint."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)
    client.post(f"/api/v1/public/applications/{token}/submit")

    resp = client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={"city": "Mumbai"}
    )
    assert resp.status_code == status.HTTP_409_CONFLICT
    assert "already been submitted" in resp.json()["detail"]


def test_submitted_cannot_modify_document_readiness(client):
    """TEST 19: Submitted application cannot be modified through document-readiness endpoint."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)
    client.post(f"/api/v1/public/applications/{token}/submit")

    resp = client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": False}
    )
    assert resp.status_code == status.HTTP_409_CONFLICT
    assert "already been submitted" in resp.json()["detail"]


def test_submitted_cannot_modify_job_preferences(client):
    """TEST 20: Submitted application cannot be modified through job-preferences endpoint."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)
    client.post(f"/api/v1/public/applications/{token}/submit")

    resp = client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["CLEANING_HOUSEKEEPING"]}
    )
    assert resp.status_code == status.HTTP_409_CONFLICT
    assert "already been submitted" in resp.json()["detail"]


def test_submitted_cannot_upload_photo(client):
    """TEST 21: Submitted application cannot upload/replace photo."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)
    client.post(f"/api/v1/public/applications/{token}/submit")

    files = {"file": ("new_selfie.png", io.BytesIO(FAKE_PNG), "image/png")}
    resp = client.post(f"/api/v1/public/applications/{token}/photo", files=files)
    assert resp.status_code == status.HTTP_409_CONFLICT
    assert "already been submitted" in resp.json()["detail"]


def test_submitted_cannot_change_language(client):
    """TEST 22: Submitted application cannot change language."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)
    client.post(f"/api/v1/public/applications/{token}/submit")

    resp = client.patch(
        f"/api/v1/public/applications/{token}/language",
        json={"language": "mr"}
    )
    assert resp.status_code == status.HTTP_409_CONFLICT
    assert "already been submitted" in resp.json()["detail"]


def test_double_submit_does_not_create_another_reference_number(client):
    """TEST 23: Double submit is idempotent and returns the same reference number."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    resp1 = client.post(f"/api/v1/public/applications/{token}/submit")
    assert resp1.status_code == status.HTTP_200_OK
    ref1 = resp1.json()["reference_number"]

    resp2 = client.post(f"/api/v1/public/applications/{token}/submit")
    assert resp2.status_code == status.HTTP_200_OK
    ref2 = resp2.json()["reference_number"]

    assert ref1 == ref2


def test_double_submit_does_not_change_submitted_at(client):
    """TEST 24: Double submit does not change submitted_at timestamp."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    resp1 = client.post(f"/api/v1/public/applications/{token}/submit")
    time1 = resp1.json()["submitted_at"]

    resp2 = client.post(f"/api/v1/public/applications/{token}/submit")
    time2 = resp2.json()["submitted_at"]

    assert time1 == time2


def test_existing_step_1_to_4_data_remains_intact_after_submission(client):
    """TEST 25: All Step 1-4 fields remain intact after submission."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    client.post(f"/api/v1/public/applications/{token}/submit")

    resp = client.get(f"/api/v1/public/applications/{token}")
    data = resp.json()
    assert data["personal"]["full_name"] == "Ramesh Kumar"
    assert data["address"]["present_address"] == "123 Main St, Shivaji Nagar"
    assert data["document_readiness"]["has_pan_card"] is True
    assert set(data["job_preferences"]) == {"SECURITY_GUARD", "DRIVER"}


def test_same_token_reopens_submitted_application(client):
    """TEST 26: Same token reopens submitted application successfully."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    submit_resp = client.post(f"/api/v1/public/applications/{token}/submit")
    assert submit_resp.status_code == status.HTTP_200_OK

    get_resp = client.get(f"/api/v1/public/applications/{token}")
    assert get_resp.status_code == status.HTTP_200_OK
    assert get_resp.json()["status"] == "submitted"
    assert get_resp.json()["reference_number"] == submit_resp.json()["reference_number"]


def test_submitted_response_no_internal_database_ids(client):
    """TEST 27: Submitted response exposes no internal database IDs."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    resp = client.post(f"/api/v1/public/applications/{token}/submit")
    data = resp.json()

    forbidden_keys = {"id", "application_id", "application_link_id", "personal_id", "address_id"}
    for key in forbidden_keys:
        assert key not in data

    get_resp = client.get(f"/api/v1/public/applications/{token}")
    get_data = get_resp.json()
    for key in forbidden_keys:
        assert key not in get_data
        if get_data.get("personal"):
            assert key not in get_data["personal"]
        if get_data.get("address"):
            assert key not in get_data["address"]
        if get_data.get("document_readiness"):
            assert key not in get_data["document_readiness"]


def test_reference_number_uniqueness_enforced(db: Session):
    """TEST 28: Reference number uniqueness is enforced at database level."""
    link1 = ApplicationLink(token="unique_tok_test_1", status="active")
    link2 = ApplicationLink(token="unique_tok_test_2", status="active")
    db.add_all([link1, link2])
    db.flush()

    app1 = CandidateApplication(
        application_link_id=link1.id,
        status="submitted",
        reference_number="APP-DUPLICATE-REF"
    )
    db.add(app1)
    db.flush()

    app2 = CandidateApplication(
        application_link_id=link2.id,
        status="submitted",
        reference_number="APP-DUPLICATE-REF"
    )
    db.add(app2)
    with pytest.raises(IntegrityError):
        db.flush()

    db.rollback()


def test_transaction_rollback_leaves_application_draft_on_validation_failure(client, db: Session):
    """TEST 29: Transaction rollback leaves application in draft if submission fails."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Incomplete application (no steps filled)
    resp = client.post(f"/api/v1/public/applications/{token}/submit")
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY

    link = db.query(ApplicationLink).filter_by(token=token).first()
    app = db.query(CandidateApplication).filter_by(application_link_id=link.id).first()
    assert app.status == "draft"
    assert app.submitted_at is None
    assert app.reference_number is None


def test_secure_photo_accessible_after_submission(client):
    """TEST 30: Secure profile photo remains retrievable after application is submitted."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]
    setup_valid_application(client, token)

    client.post(f"/api/v1/public/applications/{token}/submit")

    photo_resp = client.get(f"/api/v1/public/applications/{token}/photo")
    assert photo_resp.status_code == status.HTTP_200_OK
    assert photo_resp.content == FAKE_PNG
    assert photo_resp.headers.get("cache-control") == "private, no-store"
