import pytest
import random
import secrets
from fastapi import status
from sqlalchemy.orm import Session

from app.models.application_link import ApplicationLink
from app.models.campaign import RecruitmentCampaign, CampaignQRCode
from app.models.candidate import Candidate
from app.models.candidate_application import CandidateApplication


def test_qr_scan_always_starts_new_candidate_registration(client, db: Session):
    """
    Test Scenarios required by user:
    1. Scan the active QR code for the first time: initializes a new session and returns blank Step 1 registration form.
    2. Submit the first candidate's application successfully -> receives reference number ref_1.
    3. Scan the same QR code again: initializes a fresh independent session (active_token_2).
    4. Verify the first candidate's information is NOT displayed (blank form, not submitted).
    5. Submit a second candidate's application -> receives separate reference number ref_2.
    6. Scan the QR code a third time: initializes another fresh independent session (active_token_3).
    7. Deactivate the campaign and scan the same QR code: inactive message appears (410 Gone).
    8. Verify submitting through an already-open session is blocked by backend when inactive.
    9. Verify previously submitted candidate records are preserved in MySQL.
    """
    # Create active recruitment campaign
    unique_title = f"City Logistics Drive {secrets.token_hex(3)}"
    create_resp = client.post("/api/v1/application-links", json={
        "title": unique_title,
        "is_multi_use": True
    })
    assert create_resp.status_code == status.HTTP_201_CREATED
    data = create_resp.json()
    link_id = data["id"]
    qr_token = data["token"]
    assert data["status"].upper() == "ACTIVE"

    # 1. Candidate 1 scans active QR code -> resolve-session initializes new independent session
    s1_resp = client.post(f"/api/v1/public/applications/{qr_token}/session")
    assert s1_resp.status_code == status.HTTP_200_OK
    s1_data = s1_resp.json()
    assert s1_data["is_new_session"] is True
    assert s1_data["status"] == "active"
    cand1_token = s1_data["active_token"]
    assert cand1_token != qr_token
    assert s1_data["parent_token"] == qr_token

    # Candidate 1 checks their session state -> blank registration form, not submitted
    c1_state_resp = client.get(f"/api/v1/public/applications/{cand1_token}")
    assert c1_state_resp.status_code == status.HTTP_200_OK
    c1_state = c1_state_resp.json()
    assert c1_state["valid"] is True
    assert c1_state["status"] in ("draft", "pending")
    assert c1_state["personal"] is None
    assert c1_state["reference_number"] is None

    # 2. Candidate 1 completes and submits their application
    m1 = f"9{random.randint(100000000, 999999999)}"
    c1_payload = {
        "selected_language": "en",
        "personal": {
            "full_name": "Devendra Joshi",
            "mobile_number": m1,
            "date_of_birth": "1997-04-12",
            "gender": "male",
            "profile_photo_path": "/uploads/devendra_selfie.jpg"
        },
        "address": {
            "present_address": "42 Baner Road",
            "current_pincode": "411045",
            "city": "Pune",
            "state": "Maharashtra",
            "permanent_address": "42 Baner Road",
            "permanent_same_as_present": True
        },
        "document_readiness": {
            "has_pan_card": True,
            "has_active_bank_account": True
        },
        "job_preferences": ["WAREHOUSE_GENERAL_HELPER"]
    }
    c1_sub_resp = client.post(f"/api/v1/public/applications/{cand1_token}/submit", json=c1_payload)
    assert c1_sub_resp.status_code == status.HTTP_200_OK
    c1_sub = c1_sub_resp.json()
    assert c1_sub["status"] == "submitted"
    ref_1 = c1_sub["reference_number"]
    assert ref_1.startswith("APP-")

    # Master QR code link MUST REMAIN ACTIVE in MySQL
    db.commit()
    master_link = db.query(ApplicationLink).filter_by(id=link_id).first()
    assert master_link.status.upper() == "ACTIVE"

    # 3. Candidate 2 scans the EXACT SAME QR code again
    s2_resp = client.post(f"/api/v1/public/applications/{qr_token}/session")
    assert s2_resp.status_code == status.HTTP_200_OK
    s2_data = s2_resp.json()
    assert s2_data["is_new_session"] is True
    cand2_token = s2_data["active_token"]
    # MUST be a brand new session token, NOT Candidate 1's token
    assert cand2_token != cand1_token
    assert cand2_token != qr_token

    # 4. Verify Candidate 1's information is NOT displayed (blank form, not submitted)
    c2_state_resp = client.get(f"/api/v1/public/applications/{cand2_token}")
    assert c2_state_resp.status_code == status.HTTP_200_OK
    c2_state = c2_state_resp.json()
    assert c2_state["status"] in ("draft", "pending")
    assert c2_state["personal"] is None
    assert c2_state["reference_number"] is None

    # 5. Candidate 2 completes and submits second application
    m2 = f"8{random.randint(100000000, 999999999)}"
    c2_payload = {
        "selected_language": "mr",
        "personal": {
            "full_name": "Sunita Gaikwad",
            "mobile_number": m2,
            "date_of_birth": "1999-11-25",
            "gender": "female",
            "profile_photo_path": "/uploads/sunita_selfie.jpg"
        },
        "address": {
            "present_address": "12 Kothrud Depot",
            "current_pincode": "411038",
            "city": "Pune",
            "state": "Maharashtra",
            "permanent_address": "12 Kothrud Depot",
            "permanent_same_as_present": True
        },
        "document_readiness": {
            "has_pan_card": True,
            "has_active_bank_account": True
        },
        "job_preferences": ["SECURITY_GUARD", "CLEANING_HOUSEKEEPING"]
    }
    c2_sub_resp = client.post(f"/api/v1/public/applications/{cand2_token}/submit", json=c2_payload)
    assert c2_sub_resp.status_code == status.HTTP_200_OK
    c2_sub = c2_sub_resp.json()
    assert c2_sub["status"] == "submitted"
    ref_2 = c2_sub["reference_number"]
    assert ref_2.startswith("APP-")
    assert ref_2 != ref_1

    # 6. Candidate 3 scans the QR code a third time -> fresh session again
    s3_resp = client.post(f"/api/v1/public/applications/{qr_token}/session")
    assert s3_resp.status_code == status.HTTP_200_OK
    s3_data = s3_resp.json()
    assert s3_data["is_new_session"] is True
    cand3_token = s3_data["active_token"]
    assert cand3_token not in (cand1_token, cand2_token, qr_token)

    c3_state_resp = client.get(f"/api/v1/public/applications/{cand3_token}")
    assert c3_state_resp.status_code == status.HTTP_200_OK
    assert c3_state_resp.json()["personal"] is None
    assert c3_state_resp.json()["status"] in ("draft", "pending")

    # 7. Recruiter deactivates the campaign
    patch_inactive = client.patch(f"/api/v1/application-links/{link_id}/status", json={"status": "INACTIVE"})
    assert patch_inactive.status_code == status.HTTP_200_OK
    assert patch_inactive.json()["status"] == "INACTIVE"

    # Candidate scans inactive QR code -> MUST RETURN 403 Forbidden with exact message
    scan_inactive = client.post(f"/api/v1/public/applications/{qr_token}/session")
    assert scan_inactive.status_code == status.HTTP_403_FORBIDDEN
    assert scan_inactive.json()["detail"] == "This recruitment drive is currently inactive. You cannot submit an application at this time."

    # Also GET /public/applications/{qr_token} returns 403 Forbidden with exact message
    get_inactive = client.get(f"/api/v1/public/applications/{qr_token}")
    assert get_inactive.status_code == status.HTTP_403_FORBIDDEN
    assert get_inactive.json()["detail"] == "This recruitment drive is currently inactive. You cannot submit an application at this time."

    # 8. Candidate 3 with already-open session tries to submit -> blocked by backend with 403
    m3 = f"7{random.randint(100000000, 999999999)}"
    c3_payload = {
        "selected_language": "en",
        "personal": {
            "full_name": "Karan Malhotra",
            "mobile_number": m3,
            "date_of_birth": "1993-01-10",
            "gender": "male",
            "profile_photo_path": "/uploads/karan_selfie.jpg"
        },
        "address": {
            "present_address": "88 Aundh Road",
            "current_pincode": "411007",
            "city": "Pune",
            "state": "Maharashtra",
            "permanent_address": "88 Aundh Road",
            "permanent_same_as_present": True
        },
        "document_readiness": {
            "has_pan_card": True,
            "has_active_bank_account": True
        },
        "job_preferences": ["DRIVER"]
    }
    c3_sub_resp = client.post(f"/api/v1/public/applications/{cand3_token}/submit", json=c3_payload)
    assert c3_sub_resp.status_code == status.HTTP_403_FORBIDDEN
    assert c3_sub_resp.json()["detail"] == "This recruitment drive is currently inactive. You cannot submit an application at this time."

    # 9. Verify previously submitted candidate records are preserved in MySQL
    db.commit()
    subs_resp = client.get(f"/api/v1/application-links/{link_id}")
    assert subs_resp.status_code == status.HTTP_200_OK
    subs = subs_resp.json()["submissions"]
    assert len(subs) == 2
    refs_in_db = {s["reference_number"] for s in subs}
    assert ref_1 in refs_in_db
    assert ref_2 in refs_in_db

    # 10. Recruiter re-activates the campaign
    patch_active = client.patch(f"/api/v1/application-links/{link_id}/status", json={"status": "ACTIVE"})
    assert patch_active.status_code == status.HTTP_200_OK
    assert patch_active.json()["status"] == "ACTIVE"

    # Verify link and QR code token remain EXACTLY THE SAME (permanent QR code)
    link_check = client.get(f"/api/v1/application-links/{link_id}")
    assert link_check.status_code == status.HTTP_200_OK
    assert link_check.json()["link"]["token"] == qr_token

    # 11. Candidate scans the reactivated QR code -> successfully starts fresh session
    s4_resp = client.post(f"/api/v1/public/applications/{qr_token}/session")
    assert s4_resp.status_code == status.HTTP_200_OK
    s4_data = s4_resp.json()
    assert s4_data["is_new_session"] is True
    cand4_token = s4_data["active_token"]
    assert cand4_token not in (cand1_token, cand2_token, cand3_token, qr_token)

    # Clean up
    client.delete(f"/api/v1/application-links/{link_id}")
