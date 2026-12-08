from datetime import datetime, timedelta, timezone
import pytest
from fastapi import status
from sqlalchemy.orm import Session

from app.models.application_link import ApplicationLink
from app.models.candidate_application import CandidateApplication
from app.models.candidate_personal import CandidatePersonal
from app.models.candidate_address import CandidateAddress
from app.models.candidate_document_readiness import CandidateDocumentReadiness
from app.models.candidate_job_preference import CandidateJobPreference


ALL_SIX_ROLES = [
    "SECURITY_GUARD",
    "CLEANING_HOUSEKEEPING",
    "DRIVER",
    "WAREHOUSE_GENERAL_HELPER",
    "SANITARY_WORKER",
    "OTHER",
]


def test_save_one_job_role(client):
    """TEST 1: Save one job role."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["SECURITY_GUARD"]}
    )
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()
    assert data["job_preferences"] == ["SECURITY_GUARD"]
    assert data["current_step"] == 1
    assert data["status"] == "draft"


def test_save_multiple_job_roles(client):
    """TEST 2: Save multiple job roles."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    roles = ["SECURITY_GUARD", "DRIVER"]
    resp = client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": roles}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert set(resp.json()["job_preferences"]) == set(roles)


def test_save_all_six_roles(client):
    """TEST 3: Save all six roles."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ALL_SIX_ROLES}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert set(resp.json()["job_preferences"]) == set(ALL_SIX_ROLES)


def test_deselect_one_previously_selected_role(client):
    """TEST 4: Deselect one previously selected role."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Initially select three
    client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["SECURITY_GUARD", "DRIVER", "SANITARY_WORKER"]}
    )

    # Deselect DRIVER
    resp = client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["SECURITY_GUARD", "SANITARY_WORKER"]}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert set(resp.json()["job_preferences"]) == {"SECURITY_GUARD", "SANITARY_WORKER"}


def test_replace_complete_current_selection_safely(client):
    """TEST 5: Replace the complete current selection safely."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Initial selection
    client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["SECURITY_GUARD", "DRIVER"]}
    )

    # Completely different selection
    resp = client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["CLEANING_HOUSEKEEPING", "WAREHOUSE_GENERAL_HELPER", "OTHER"]}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert set(resp.json()["job_preferences"]) == {
        "CLEANING_HOUSEKEEPING",
        "WAREHOUSE_GENERAL_HELPER",
        "OTHER",
    }


def test_empty_role_list_allowed_for_draft_autosave(client):
    """TEST 6: Empty role list allowed for draft/autosave if needed."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Initial selection
    client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["SECURITY_GUARD"]}
    )

    # Deselect all in draft
    resp = client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": []}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["job_preferences"] == []


def test_final_step_4_completion_rejects_zero_selected_roles(client):
    """TEST 7: Final Step 4 completion rejects zero selected roles."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # 1. Reject via ?complete=true query param
    resp1 = client.patch(
        f"/api/v1/public/applications/{token}/job-preferences?complete=true",
        json={"job_roles": []}
    )
    assert resp1.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY

    # 2. Reject via validate_completion payload flag
    resp2 = client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": [], "validate_completion": True}
    )
    assert resp2.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


@pytest.mark.parametrize("role", ALL_SIX_ROLES)
def test_accept_each_allowed_role_individually(client, role):
    """TEST 8: Accept each allowed role individually."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": [role]}
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["job_preferences"] == [role]


def test_reject_invalid_role_values(client):
    """TEST 9: Reject invalid role values with 422."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["MANAGER"]}
    )
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_reject_arbitrary_role_strings(client):
    """TEST 10: Reject arbitrary role strings."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    resp = client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["<script>alert(1)</script>", "arbitrary_custom_role"]}
    )
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_prevent_duplicate_role_rows(client, db: Session):
    """TEST 11: Prevent duplicate role rows."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Send duplicates in list
    resp = client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["SECURITY_GUARD", "SECURITY_GUARD", "DRIVER", "DRIVER"]}
    )
    assert resp.status_code == status.HTTP_200_OK

    link = db.query(ApplicationLink).filter_by(token=token).first()
    app = link.application
    prefs = db.query(CandidateJobPreference).filter_by(application_id=app.id).all()
    roles_in_db = [p.job_role for p in prefs]
    assert len(roles_in_db) == len(set(roles_in_db))
    assert set(roles_in_db) == {"SECURITY_GUARD", "DRIVER"}


def test_prevent_duplicate_candidate_applications(client, db: Session):
    """TEST 12: Prevent duplicate candidate applications."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    link = db.query(ApplicationLink).filter_by(token=token).first()

    # Repeat updates
    client.patch(f"/api/v1/public/applications/{token}/job-preferences", json={"job_roles": ["SECURITY_GUARD"]})
    client.patch(f"/api/v1/public/applications/{token}/job-preferences", json={"job_roles": ["DRIVER"]})

    db.commit()
    assert db.query(CandidateApplication).filter_by(application_link_id=link.id).count() == 1


def test_load_saved_job_preferences(client):
    """TEST 13: Load saved job preferences via GET /applications/{token}."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["WAREHOUSE_GENERAL_HELPER", "OTHER"]}
    )

    get_resp = client.get(f"/api/v1/public/applications/{token}")
    assert get_resp.status_code == status.HTTP_200_OK
    assert set(get_resp.json()["job_preferences"]) == {"WAREHOUSE_GENERAL_HELPER", "OTHER"}


def test_restore_multiple_roles_correctly(client):
    """TEST 14: Restore multiple roles correctly."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    roles = ["SECURITY_GUARD", "DRIVER", "SANITARY_WORKER"]
    client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": roles}
    )

    # Resume
    resume_resp = client.get(f"/api/v1/public/applications/{token}")
    assert resume_resp.status_code == status.HTTP_200_OK
    assert set(resume_resp.json()["job_preferences"]) == set(roles)


def test_invalid_token_returns_404(client):
    """TEST 15: Invalid token returns 404."""
    resp = client.patch(
        "/api/v1/public/applications/non_existent_token_404/job-preferences",
        json={"job_roles": ["SECURITY_GUARD"]}
    )
    assert resp.status_code == status.HTTP_404_NOT_FOUND


def test_disabled_token_returns_410(client, db: Session):
    """TEST 16: Disabled token returns 410."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    link = db.query(ApplicationLink).filter_by(token=token).first()
    link.status = "disabled"
    db.commit()

    resp = client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["SECURITY_GUARD"]}
    )
    assert resp.status_code == status.HTTP_410_GONE


def test_expired_token_returns_410(client, db: Session):
    """TEST 17: Expired token returns 410."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    link = db.query(ApplicationLink).filter_by(token=token).first()
    link.expires_at = datetime.now(timezone.utc) - timedelta(hours=1)
    db.commit()

    resp = client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["SECURITY_GUARD"]}
    )
    assert resp.status_code == status.HTTP_410_GONE


def test_existing_step_1_data_remains_intact(client):
    """TEST 18: Existing Step 1 data remains intact."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Save Step 1
    client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"full_name": "Ramesh Kumar", "gender": "male"}
    )

    # Save Step 4
    client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["SECURITY_GUARD"]}
    )

    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["personal"]["full_name"] == "Ramesh Kumar"
    assert resp.json()["personal"]["gender"] == "male"
    assert resp.json()["job_preferences"] == ["SECURITY_GUARD"]


def test_existing_step_2_data_remains_intact(client):
    """TEST 19: Existing Step 2 data remains intact."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Save Step 2
    client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={
            "present_address": "456 Sector 18",
            "current_pincode": "110001",
            "city": "New Delhi",
            "state": "Delhi"
        }
    )

    # Save Step 4
    client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["DRIVER"]}
    )

    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["address"]["city"] == "New Delhi"
    assert resp.json()["address"]["current_pincode"] == "110001"
    assert resp.json()["job_preferences"] == ["DRIVER"]


def test_existing_step_3_data_remains_intact(client):
    """TEST 20: Existing Step 3 data remains intact."""
    create_resp = client.post("/api/v1/application-links", json={})
    token = create_resp.json()["token"]

    # Save Step 3
    client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": True, "has_active_bank_account": False}
    )

    # Save Step 4
    client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": ["CLEANING_HOUSEKEEPING"]}
    )

    resp = client.get(f"/api/v1/public/applications/{token}")
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json()["document_readiness"]["has_pan_card"] is True
    assert resp.json()["document_readiness"]["has_active_bank_account"] is False
    assert resp.json()["job_preferences"] == ["CLEANING_HOUSEKEEPING"]
