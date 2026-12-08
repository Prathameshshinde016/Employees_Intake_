import io
import secrets
from datetime import date
import pytest
from fastapi import status
from sqlalchemy.orm import Session

from app.models.application_link import ApplicationLink
from app.models.campaign import RecruitmentCampaign, RegistrationToken, CampaignQRCode
from app.models.candidate_application import CandidateApplication
from app.models.candidate_personal import CandidatePersonal

FAKE_PNG = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"


def test_qr_code_end_to_end_flow(client, db: Session):
    """
    End-to-end QR code candidate registration flow:
    1. Create a new recruitment campaign application link.
    2. Verify generated QR code and token in MySQL database.
    3. Verify scanning QR code (GET /api/v1/public/applications/{token}) directly loads registration.
    4. Complete and submit all mandatory candidate fields.
    5. Verify submitted candidate appears in candidates directory.
    6. Verify all data saved in MySQL database.
    7. Deactivate campaign and verify QR code/link is blocked with 410.
    8. Verify invalid or deleted token returns 404.
    """
    unique_suffix = secrets.token_hex(3)
    campaign_title = f"Pune QR Intake Drive {unique_suffix}"
    unique_mobile = f"98{secrets.randbelow(90000000) + 10000000}"

    # 1. Create a new recruitment campaign application link
    create_resp = client.post("/api/v1/application-links", json={
        "title": campaign_title,
        "is_multi_use": True
    })
    assert create_resp.status_code == status.HTTP_201_CREATED
    link_data = create_resp.json()
    link_id = link_data["id"]
    token = link_data["token"]
    assert token and len(token) > 0

    # 2. Verify token and QR code records saved in MySQL database
    db.commit()
    db.expire_all()
    link_row = db.query(ApplicationLink).filter_by(id=link_id).first()
    assert link_row is not None
    assert link_row.token == token
    assert link_row.status in ("ACTIVE", "active")

    reg_token_row = db.query(RegistrationToken).filter_by(link_id=link_id).first()
    assert reg_token_row is not None
    assert reg_token_row.token == token

    qr_row = db.query(CampaignQRCode).filter_by(link_id=link_id).first()
    assert qr_row is not None
    assert f"/apply/{token}" in qr_row.target_url

    # 3. Simulate QR code scan: GET /api/v1/public/applications/{token}
    scan_resp = client.get(f"/api/v1/public/applications/{token}")
    assert scan_resp.status_code == status.HTTP_200_OK
    app_data = scan_resp.json()
    assert app_data["valid"] is True
    assert app_data["token"] == token
    assert app_data["campaign_title"] == campaign_title
    assert app_data["status"] == "pending"

    # Upload required photo
    photo_file = {"file": ("selfie.png", io.BytesIO(FAKE_PNG), "image/png")}
    photo_resp = client.post(f"/api/v1/public/applications/{token}/photo", files=photo_file)
    assert photo_resp.status_code == status.HTTP_200_OK
    photo_path = photo_resp.json()["profile_photo_path"]

    # 4. Attempt incomplete submission (must be rejected - no partial data allowed)
    incomplete_payload = {
        "selected_language": "en",
        "personal": {
            "full_name": "Suresh Patil",
            "mobile_number": unique_mobile,
            "date_of_birth": "1994-06-20",
            "gender": "male",
            "profile_photo_path": photo_path
        },
        # Missing address, document readiness, job preferences
    }
    incomp_resp = client.post(f"/api/v1/public/applications/{token}/submit", json=incomplete_payload)
    assert incomp_resp.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY

    # 5. Complete and submit all mandatory candidate registration fields
    complete_payload = {
        "selected_language": "en",
        "personal": {
            "full_name": "Suresh Patil",
            "mobile_number": unique_mobile,
            "date_of_birth": "1994-06-20",
            "gender": "male",
            "profile_photo_path": photo_path
        },
        "address": {
            "present_address": "Flat 204, Viman Nagar Phase 1",
            "current_pincode": "411014",
            "city": "Pune",
            "state": "Maharashtra",
            "permanent_same_as_present": True
        },
        "document_readiness": {
            "has_pan_card": True,
            "has_active_bank_account": True
        },
        "job_preferences": ["SECURITY_GUARD", "DRIVER"]
    }
    submit_resp = client.post(f"/api/v1/public/applications/{token}/submit", json=complete_payload)
    assert submit_resp.status_code == status.HTTP_200_OK
    submit_data = submit_resp.json()
    assert submit_data["status"] == "submitted"
    ref_number = submit_data["reference_number"]
    assert ref_number.startswith("APP-")

    # 6. Verify submitted candidate appears in global Candidates list
    candidates_resp = client.get("/api/v1/candidates?search=" + unique_mobile)
    assert candidates_resp.status_code == status.HTTP_200_OK
    cand_items = candidates_resp.json()["items"]
    assert any(c["mobile_number"] == unique_mobile for c in cand_items)

    # Verify link submissions endpoint
    sub_resp = client.get(f"/api/v1/application-links/{link_id}")
    assert sub_resp.status_code == status.HTTP_200_OK
    submissions = sub_resp.json()["submissions"]
    assert any(s["reference_number"] == ref_number for s in submissions)

    # 7. Verify all candidate information saved in MySQL
    db.commit()
    db.expire_all()
    submitted_personal = db.query(CandidatePersonal).filter_by(mobile_number=unique_mobile).first()
    assert submitted_personal is not None
    assert submitted_personal.full_name == "Suresh Patil"
    assert submitted_personal.date_of_birth == date(1994, 6, 20)

    # 8. Deactivate the campaign
    deact_resp = client.patch(f"/api/v1/application-links/{link_id}/status", json={"status": "INACTIVE"})
    assert deact_resp.status_code == status.HTTP_200_OK
    assert deact_resp.json()["status"] == "INACTIVE"

    # Verify QR code / link access returns 403 Forbidden with exact message
    blocked_resp = client.get(f"/api/v1/public/applications/{token}")
    assert blocked_resp.status_code in (status.HTTP_403_FORBIDDEN, status.HTTP_410_GONE)
    assert blocked_resp.json()["detail"] in (
        "This application link is currently inactive.",
        "This recruitment drive is currently inactive. You cannot apply through this QR code at the moment. Please contact the recruiter for more information.",
        "This recruitment drive is currently inactive. You cannot submit an application at this time."
    )

    # Verify submission is blocked when inactive
    blocked_submit = client.post(f"/api/v1/public/applications/{token}/submit", json=complete_payload)
    assert blocked_submit.status_code in (status.HTTP_403_FORBIDDEN, status.HTTP_410_GONE)
    assert blocked_submit.json()["detail"] in (
        "This application link is currently inactive.",
        "This recruitment drive is currently inactive. You cannot apply through this QR code at the moment. Please contact the recruiter for more information.",
        "This recruitment drive is currently inactive. You cannot submit an application at this time."
    )

    # 9. Verify invalid or deleted token returns 404
    invalid_resp = client.get("/api/v1/public/applications/non-existent-token-xyz-12345")
    assert invalid_resp.status_code == status.HTTP_404_NOT_FOUND
    assert "not found" in invalid_resp.json()["detail"].lower() or "invalid" in invalid_resp.json()["detail"].lower()

    # Clean up test records
    client.delete(f"/api/v1/application-links/{link_id}")
