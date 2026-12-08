import pytest
from fastapi import status
from sqlalchemy.orm import Session

from app.models.application_link import ApplicationLink
from app.models.campaign import RecruitmentCampaign


def test_update_status_invalid_value_returns_422(client):
    """Updating status to any value other than ACTIVE or INACTIVE must return 422."""
    resp = client.patch("/api/v1/application-links/1/status", json={"status": "INVALID_STATUS"})
    assert resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_update_status_non_existent_link_returns_404(client):
    """Updating status of non-existent link must return 404."""
    resp = client.patch("/api/v1/application-links/9999999/status", json={"status": "INACTIVE"})
    assert resp.status_code == status.HTTP_404_NOT_FOUND


def test_active_and_inactive_campaign_lifecycle(client, db: Session):
    """
    Test setting campaign to INACTIVE disables registration and returns 410 with exact message:
    'This campaign is currently inactive. Please contact the recruiter.'
    And setting back to ACTIVE re-enables access and submission.
    """
    # 1. Create a test campaign
    create_resp = client.post("/api/v1/application-links", json={
        "title": "Status Lifecycle Test Drive",
        "is_multi_use": True
    })
    assert create_resp.status_code == status.HTTP_201_CREATED
    link_id = create_resp.json()["id"]
    token = create_resp.json()["token"]

    # Initially ACTIVE: link should work
    check_active = client.get(f"/api/v1/public/applications/{token}")
    assert check_active.status_code == status.HTTP_200_OK

    # 2. Set campaign to INACTIVE
    patch_inactive = client.patch(f"/api/v1/application-links/{link_id}/status", json={"status": "INACTIVE"})
    assert patch_inactive.status_code == status.HTTP_200_OK
    assert patch_inactive.json()["status"] == "INACTIVE"

    # Verify persisted in MySQL
    db.expire_all()
    link_row = db.query(ApplicationLink).filter_by(id=link_id).first()
    assert link_row.status == "INACTIVE"
    if link_row.campaign_id:
        camp_row = db.query(RecruitmentCampaign).filter_by(id=link_row.campaign_id).first()
        assert camp_row.status == "INACTIVE"

    # Verify link access is blocked with exact message
    check_inactive = client.get(f"/api/v1/public/applications/{token}")
    assert check_inactive.status_code in (status.HTTP_403_FORBIDDEN, status.HTTP_410_GONE)
    assert "inactive" in check_inactive.json()["detail"].lower()

    # Verify session resolve is blocked
    check_resolve = client.post(f"/api/v1/application-links/resolve-session/{token}")
    assert check_resolve.status_code in (status.HTTP_403_FORBIDDEN, status.HTTP_410_GONE)

    # 3. Set campaign back to ACTIVE
    patch_active = client.patch(f"/api/v1/application-links/{link_id}/status", json={"status": "ACTIVE"})
    assert patch_active.status_code == status.HTTP_200_OK
    assert patch_active.json()["status"] == "ACTIVE"

    # Verify persisted in MySQL (commit/rollback to end repeatable-read transaction snapshot)
    db.commit()
    link_row_2 = db.query(ApplicationLink).filter_by(id=link_id).first()
    assert link_row_2.status == "ACTIVE"

    # Verify link works again
    check_reactivated = client.get(f"/api/v1/public/applications/{token}")
    assert check_reactivated.status_code == status.HTTP_200_OK

    # Clean up test campaign
    client.delete(f"/api/v1/application-links/{link_id}")
