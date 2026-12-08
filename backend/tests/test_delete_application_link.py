import pytest
from fastapi import status
from sqlalchemy.orm import Session

from app.models.application_link import ApplicationLink
from app.models.campaign import CampaignQRCode, RegistrationToken, RecruitmentCampaign
from app.models.candidate import Candidate
from app.models.candidate_application import CandidateApplication


def test_delete_non_existent_link_returns_404(client):
    """Deleting a non-existent link ID must return 404 Not Found."""
    resp = client.delete("/api/v1/application-links/9999999")
    assert resp.status_code == status.HTTP_404_NOT_FOUND
    assert "not found" in resp.json()["detail"].lower()


def test_delete_link_with_submitted_candidates_is_prevented(client, db: Session):
    """
    Requirement: Prevent deletion if the campaign has submitted candidate registrations.
    Must return 400 Bad Request and not delete the link.
    """
    # Create campaign link
    create_resp = client.post("/api/v1/application-links", json={
        "title": "Campaign With Submissions Test",
        "is_multi_use": True
    })
    assert create_resp.status_code == status.HTTP_201_CREATED
    link_id = create_resp.json()["id"]

    # Add a submitted candidate application under this link
    sub_app = CandidateApplication(
        application_link_id=link_id,
        selected_language="en",
        current_step=4,
        status="submitted",
        reference_number="TEST-SUB-9999"
    )
    db.add(sub_app)
    db.commit()

    # Attempt deletion
    del_resp = client.delete(f"/api/v1/application-links/{link_id}")
    assert del_resp.status_code == status.HTTP_400_BAD_REQUEST
    assert "submitted candidate registrations" in del_resp.json()["detail"]

    # Verify link still exists in database
    link_in_db = db.query(ApplicationLink).filter_by(id=link_id).first()
    assert link_in_db is not None

    # Clean up test submission
    db.delete(sub_app)
    db.commit()
    # Now deletion should succeed
    del_resp2 = client.delete(f"/api/v1/application-links/{link_id}")
    assert del_resp2.status_code == status.HTTP_200_OK


def test_delete_link_successfully_cleans_up_records(client, db: Session):
    """
    Requirement:
    - Implement actual deletion using Python backend and MySQL database.
    - Delete selected campaign using its unique application_link ID.
    - Clean up QR code and tokens.
    - Do not delete unrelated campaigns.
    """
    # 1. Create unrelated link to ensure it's untouched
    unrelated_resp = client.post("/api/v1/application-links", json={
        "title": "Unrelated Active Campaign",
        "is_multi_use": True
    })
    unrelated_id = unrelated_resp.json()["id"]

    # 2. Create target link to delete
    target_resp = client.post("/api/v1/application-links", json={
        "title": "Target Campaign To Delete",
        "is_multi_use": True
    })
    target_id = target_resp.json()["id"]

    target_link = db.query(ApplicationLink).filter_by(id=target_id).first()
    campaign_id = target_link.campaign_id

    # Add associated QR code
    qr = CampaignQRCode(
        link_id=target_id,
        qr_type="campaign",
        target_url=f"https://onboarding.hktpl.com/apply/{target_link.token}"
    )
    db.add(qr)
    # Add registration token
    tok = RegistrationToken(
        link_id=target_id,
        token=f"test-tok-{target_id}",
        token_type="campaign"
    )
    db.add(tok)
    db.commit()

    # 3. Call DELETE API
    del_resp = client.delete(f"/api/v1/application-links/{target_id}")
    assert del_resp.status_code == status.HTTP_200_OK
    assert del_resp.json()["success"] is True

    # 4. Verify target link is deleted
    assert db.query(ApplicationLink).filter_by(id=target_id).first() is None
    # Verify QR code is deleted
    assert db.query(CampaignQRCode).filter_by(link_id=target_id).count() == 0
    # Verify token is deleted
    assert db.query(RegistrationToken).filter_by(link_id=target_id).count() == 0

    # Verify associated RecruitmentCampaign is deleted
    if campaign_id:
        assert db.query(RecruitmentCampaign).filter_by(id=campaign_id).first() is None

    # 5. Verify unrelated link is still alive
    assert db.query(ApplicationLink).filter_by(id=unrelated_id).first() is not None

    # Clean up unrelated link
    client.delete(f"/api/v1/application-links/{unrelated_id}")
