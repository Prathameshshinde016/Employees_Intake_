import uuid
from datetime import datetime, timedelta, timezone
from fastapi import status

from app.models.application_link import ApplicationLink
from app.models.campaign import RecruitmentCampaign


def test_public_campaigns_handles_duplicate_title_and_mixed_case_status(client, db):
    """
    Regression test for HTTP 500 on GET /api/v1/public/campaigns:
    1. Must handle both lowercase ('active') and uppercase ('ACTIVE') statuses.
    2. Must NOT crash with IntegrityError when an active RecruitmentCampaign owns a disabled
       ApplicationLink while another active ApplicationLink shares the same title.
    3. Must NOT mutate database rows on GET.
    4. Must NOT expose recruiter-only fields or candidate PII.
    """
    shared_title = f"Shared Drive {uuid.uuid4().hex[:6]}"

    camp_with_disabled_link = RecruitmentCampaign(
        title=shared_title,
        purpose="Walk-in Drive",
        description="Campaign whose own link was disabled",
        status="active",
    )
    db.add(camp_with_disabled_link)
    db.flush()

    disabled_link = ApplicationLink(
        campaign_id=camp_with_disabled_link.id,
        token=f"disabled-{uuid.uuid4().hex[:8]}",
        title=shared_title,
        status="disabled",
        is_multi_use=True,
    )
    unlinked_active_link = ApplicationLink(
        campaign_id=None,
        token=f"unlinked-{uuid.uuid4().hex[:8]}",
        title=shared_title,
        status="active",
        is_multi_use=True,
        created_by="secret_recruiter_user",
    )

    active_camp = RecruitmentCampaign(
        title=f"Live Active Drive {uuid.uuid4().hex[:6]}",
        purpose="Security Staffing",
        description="Open drive",
        status="ACTIVE",
    )
    db.add(active_camp)
    db.flush()

    active_link = ApplicationLink(
        campaign_id=active_camp.id,
        token=f"active-{uuid.uuid4().hex[:8]}",
        title=active_camp.title,
        status="ACTIVE",
        is_multi_use=True,
    )

    expired_camp = RecruitmentCampaign(
        title=f"Expired Drive {uuid.uuid4().hex[:6]}",
        purpose="Expired",
        status="ACTIVE",
    )
    db.add(expired_camp)
    db.flush()

    expired_link = ApplicationLink(
        campaign_id=expired_camp.id,
        token=f"expired-{uuid.uuid4().hex[:8]}",
        title=expired_camp.title,
        status="ACTIVE",
        is_multi_use=True,
        expires_at=datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(days=1),
    )

    db.add_all([disabled_link, unlinked_active_link, active_link, expired_link])
    db.commit()

    try:
        resp = client.get("/api/v1/public/campaigns")
        assert resp.status_code == status.HTTP_200_OK
        items = resp.json()
        assert isinstance(items, list)

        tokens = {item["token"]: item for item in items}
        assert active_link.token in tokens
        assert unlinked_active_link.token in tokens
        assert disabled_link.token not in tokens
        assert expired_link.token not in tokens

        # Verify no DB mutation occurred on GET
        db.expire_all()
        refreshed_unlinked = db.query(ApplicationLink).filter_by(id=unlinked_active_link.id).first()
        assert refreshed_unlinked.campaign_id is None

        # Verify response includes required fields and omits recruiter/PII data
        sample = tokens[active_link.token]
        assert sample["title"] == active_camp.title
        assert "/apply/" in sample["application_link"]
        assert "created_by" not in sample
        assert "mobile_number" not in sample
        assert "full_name" not in sample

        # Verify clicking the returned campaign starts a fresh candidate session
        sess_resp = client.post(f"/api/v1/public/applications/{active_link.token}/session")
        assert sess_resp.status_code == status.HTTP_200_OK
        sess_data = sess_resp.json()
        assert sess_data["is_new_session"] is True
        assert sess_data["campaign_title"] == active_camp.title
    finally:
        # Clean up test records safely
        from app.models.candidate_application import CandidateApplication
        from app.models.campaign import RegistrationToken

        for lnk_id in (disabled_link.id, unlinked_active_link.id, active_link.id, expired_link.id):
            db.query(CandidateApplication).filter_by(application_link_id=lnk_id).delete(synchronize_session=False)
            db.query(RegistrationToken).filter_by(link_id=lnk_id).delete(synchronize_session=False)
        db.query(ApplicationLink).filter(
            ApplicationLink.id.in_([disabled_link.id, unlinked_active_link.id, active_link.id, expired_link.id])
        ).delete(synchronize_session=False)
        db.query(RecruitmentCampaign).filter(
            RecruitmentCampaign.id.in_([camp_with_disabled_link.id, active_camp.id, expired_camp.id])
        ).delete(synchronize_session=False)
        db.commit()


def test_public_campaigns_returns_empty_list_when_none_active(client, db, monkeypatch):
    """When no active campaigns exist, endpoint must return HTTP 200 and [] rather than HTTP 500."""
    from app.services.application_link_service import ApplicationLinkService

    original_get = ApplicationLinkService.get_available_campaigns

    # Test directly with an empty query result via patched query chain
    resp_before = client.get("/api/v1/public/campaigns")
    assert resp_before.status_code == status.HTTP_200_OK

    monkeypatch.setattr(ApplicationLinkService, "get_available_campaigns", lambda self: [])
    resp = client.get("/api/v1/public/campaigns")
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json() == []
    monkeypatch.setattr(ApplicationLinkService, "get_available_campaigns", original_get)
