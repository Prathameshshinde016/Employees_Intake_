import io
import secrets
import pytest
from fastapi import status


FAKE_PNG = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"


def create_candidate_helper(client, name="Test Candidate", mobile=None, language="en", has_pan=True, has_bank=True, roles=None, submit=False):
    if not mobile:
        mobile = f"97{secrets.randbelow(90000000) + 10000000}"
    if roles is None:
        roles = ["SECURITY_GUARD"]

    link_res = client.post("/api/v1/application-links", json={"title": f"Link for {name}"})
    assert link_res.status_code == 201
    link_data = link_res.json()
    token = link_data["token"]
    link_id = link_data["id"]

    # Language
    if language != "en":
        lang_res = client.patch(f"/api/v1/public/applications/{token}/language", json={"language": language})
        assert lang_res.status_code == 200

    # Step 1: Personal
    client.patch(
        f"/api/v1/public/applications/{token}/personal",
        json={"full_name": name, "mobile_number": mobile, "date_of_birth": "1994-06-20", "gender": "male"}
    )
    # Profile photo
    files = {"file": ("selfie.png", io.BytesIO(FAKE_PNG), "image/png")}
    client.post(f"/api/v1/public/applications/{token}/photo", files=files)

    # Step 2: Address
    client.patch(
        f"/api/v1/public/applications/{token}/address",
        json={"present_address": "Test Street 101", "current_pincode": "400001", "city": "Mumbai", "state": "Maharashtra"}
    )

    # Step 3: Document Readiness
    client.patch(
        f"/api/v1/public/applications/{token}/document-readiness",
        json={"has_pan_card": has_pan, "has_active_bank_account": has_bank}
    )

    # Step 4: Job Preferences
    client.patch(
        f"/api/v1/public/applications/{token}/job-preferences",
        json={"job_roles": roles}
    )

    ref_number = None
    if submit:
        sub_res = client.post(f"/api/v1/public/applications/{token}/submit")
        assert sub_res.status_code == 200
        ref_number = sub_res.json()["reference_number"]

    # Get app id
    app_info = client.get(f"/api/v1/public/applications/{token}").json()

    return {
        "link_id": link_id,
        "token": token,
        "name": name,
        "mobile": mobile,
        "reference_number": ref_number,
        "language": language,
        "has_pan": has_pan,
        "has_bank": has_bank,
        "roles": roles,
        "submitted": submit
    }


def test_empty_result(client):
    """1. Empty result returns 200 with empty list and total 0."""
    res = client.get("/api/v1/candidates?search=NONEXISTENT_XYZ_SEARCH_KEY_123456")
    assert res.status_code == 200
    data = res.json()
    assert data["items"] == []
    assert data["total"] == 0

    # Also verify the alias route /application-links/submissions
    res_alias = client.get("/api/v1/application-links/submissions?search=NONEXISTENT_XYZ_SEARCH_KEY_123456")
    assert res_alias.status_code == 200
    assert res_alias.json()["items"] == []


def test_pagination(client):
    """2. Pagination with skip and limit works properly."""
    res_page1 = client.get("/api/v1/candidates?skip=0&limit=2")
    assert res_page1.status_code == 200
    data1 = res_page1.json()
    assert len(data1["items"]) <= 2
    assert data1["skip"] == 0
    assert data1["limit"] == 2

    if data1["total"] > 1:
        res_page2 = client.get("/api/v1/candidates?skip=1&limit=1")
        assert res_page2.status_code == 200
        data2 = res_page2.json()
        assert len(data2["items"]) == 1
        assert data2["skip"] == 1
        assert data2["limit"] == 1
        # Item in skip=1 should match item at index 1 of skip=0
        if len(data1["items"]) > 1:
            assert data2["items"][0]["id"] == data1["items"][1]["id"]


def test_search_by_name(client):
    """3. Search by candidate name (case-insensitive)."""
    unique_name = f"Aarav UniqueName {secrets.token_hex(4)}"
    candidate = create_candidate_helper(client, name=unique_name)

    res = client.get(f"/api/v1/candidates?search=Aarav UniqueName")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] >= 1
    found = any(c["full_name"] == unique_name for c in data["items"])
    assert found is True


def test_search_by_mobile(client):
    """4. Search by candidate mobile number."""
    unique_mobile = f"96{secrets.randbelow(90000000) + 10000000}"
    candidate = create_candidate_helper(client, mobile=unique_mobile)

    res = client.get(f"/api/v1/candidates?search={unique_mobile}")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] >= 1
    found = any(c["mobile_number"] == unique_mobile for c in data["items"])
    assert found is True


def test_search_by_reference_number(client):
    """5. Search by reference number."""
    candidate = create_candidate_helper(client, submit=True)
    ref = candidate["reference_number"]
    assert ref is not None

    res = client.get(f"/api/v1/candidates?search={ref}")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] >= 1
    found = any(c["reference_number"] == ref for c in data["items"])
    assert found is True


def test_status_filter(client):
    """6. Status filter (draft vs submitted)."""
    # Create draft
    draft_cand = create_candidate_helper(client, name="Draft Person", submit=False)
    # Create submitted
    sub_cand = create_candidate_helper(client, name="Submitted Person", submit=True)

    # Filter submitted
    res_sub = client.get("/api/v1/candidates?status=submitted&limit=50")
    assert res_sub.status_code == 200
    for item in res_sub.json()["items"]:
        assert item["status"] == "submitted"

    # Filter draft
    res_draft = client.get("/api/v1/candidates?status=draft&limit=50")
    assert res_draft.status_code == 200
    for item in res_draft.json()["items"]:
        assert item["status"] == "draft"


def test_job_role_filter(client):
    """7. Role filter."""
    unique_mobile = f"95{secrets.randbelow(90000000) + 10000000}"
    cand = create_candidate_helper(client, mobile=unique_mobile, roles=["CLEANING_HOUSEKEEPING"])

    res = client.get("/api/v1/candidates?job_role=CLEANING_HOUSEKEEPING&limit=50")
    assert res.status_code == 200
    items = res.json()["items"]
    assert len(items) >= 1
    found = any(c["mobile_number"] == unique_mobile for c in items)
    assert found is True
    for item in items:
        assert "CLEANING_HOUSEKEEPING" in item["job_roles"]


def test_language_filter(client):
    """8. Language filter."""
    unique_mobile = f"94{secrets.randbelow(90000000) + 10000000}"
    cand = create_candidate_helper(client, mobile=unique_mobile, language="hi")

    res = client.get("/api/v1/candidates?selected_language=hi&limit=50")
    assert res.status_code == 200
    items = res.json()["items"]
    assert len(items) >= 1
    found = any(c["mobile_number"] == unique_mobile for c in items)
    assert found is True
    for item in items:
        assert item["selected_language"] == "hi"


def test_pan_readiness_filter(client):
    """9. PAN readiness filter."""
    unique_mobile = f"93{secrets.randbelow(90000000) + 10000000}"
    cand = create_candidate_helper(client, mobile=unique_mobile, has_pan=True)

    res = client.get("/api/v1/candidates?has_pan_card=true&limit=50")
    assert res.status_code == 200
    items = res.json()["items"]
    assert len(items) >= 1
    found = any(c["mobile_number"] == unique_mobile for c in items)
    assert found is True
    for item in items:
        assert item["has_pan_card"] is True


def test_bank_readiness_filter(client):
    """10. Bank readiness filter."""
    unique_mobile = f"92{secrets.randbelow(90000000) + 10000000}"
    cand = create_candidate_helper(client, mobile=unique_mobile, has_bank=True)

    res = client.get("/api/v1/candidates?has_active_bank_account=true&limit=50")
    assert res.status_code == 200
    items = res.json()["items"]
    assert len(items) >= 1
    found = any(c["mobile_number"] == unique_mobile for c in items)
    assert found is True
    for item in items:
        assert item["has_active_bank_account"] is True


def test_source_link_filter(client):
    """11. Source link filter."""
    cand = create_candidate_helper(client, name="Source Link Test")
    link_id = cand["link_id"]

    res = client.get(f"/api/v1/candidates?link_id={link_id}")
    assert res.status_code == 200
    items = res.json()["items"]
    assert len(items) >= 1
    for item in items:
        assert item["link_id"] == link_id


def test_sorting(client):
    """12. Sorting by created_at and submitted_at."""
    # created_at asc
    res_asc = client.get("/api/v1/candidates?sort_by=created_at&sort_order=asc&limit=10")
    assert res_asc.status_code == 200
    items_asc = res_asc.json()["items"]
    if len(items_asc) >= 2:
        assert items_asc[0]["created_at"] <= items_asc[-1]["created_at"]

    # created_at desc
    res_desc = client.get("/api/v1/candidates?sort_by=created_at&sort_order=desc&limit=10")
    assert res_desc.status_code == 200
    items_desc = res_desc.json()["items"]
    if len(items_desc) >= 2:
        assert items_desc[0]["created_at"] >= items_desc[-1]["created_at"]

    # submitted_at desc
    res_sub = client.get("/api/v1/candidates?sort_by=submitted_at&sort_order=desc&status=submitted&limit=10")
    assert res_sub.status_code == 200
    items_sub = res_sub.json()["items"]
    if len(items_sub) >= 2:
        assert items_sub[0]["submitted_at"] >= items_sub[-1]["submitted_at"]


def test_invalid_pagination_values(client):
    """13. Invalid pagination values return 422."""
    res_neg_skip = client.get("/api/v1/candidates?skip=-1")
    assert res_neg_skip.status_code == 422

    res_zero_limit = client.get("/api/v1/candidates?limit=0")
    assert res_zero_limit.status_code == 422

    res_huge_limit = client.get("/api/v1/candidates?limit=200")
    assert res_huge_limit.status_code == 422


def test_existing_endpoint_regression(client):
    """14. Ensure existing endpoints continue working unchanged."""
    # Create link
    create_res = client.post("/api/v1/application-links", json={"title": "Regression Link Test", "is_multi_use": True})
    assert create_res.status_code == 201
    link_data = create_res.json()
    token = link_data["token"]
    link_id = link_data["id"]

    # Resolve session
    res_session = client.post(f"/api/v1/application-links/resolve-session/{token}")
    assert res_session.status_code == 200
    assert "active_token" in res_session.json()

    # Get link submissions: GET /application-links/{link_id}
    res_link = client.get(f"/api/v1/application-links/{link_id}")
    assert res_link.status_code == 200
    data_link = res_link.json()
    assert "link" in data_link
    assert "submissions" in data_link
    assert data_link["link"]["id"] == link_id

    # Get submission detail: GET /application-links/submissions/{app_id}
    # First find application id
    app_res = client.get(f"/api/v1/public/applications/{token}")
    assert app_res.status_code == 200
    # Use candidate directory to find id
    cand_res = client.get(f"/api/v1/candidates?link_id={link_id}")
    assert cand_res.status_code == 200
    app_id = cand_res.json()["items"][0]["id"]

    dossier_res = client.get(f"/api/v1/application-links/submissions/{app_id}")
    assert dossier_res.status_code == 200
    dossier_data = dossier_res.json()
    assert dossier_data["id"] == app_id
    assert "personal" in dossier_data
    assert "address" in dossier_data
    assert "document_readiness" in dossier_data
    assert "job_preferences" in dossier_data
    # Existing dossier detail contract continues to supply link_token for recruiter context
    assert "link_token" in dossier_data


def test_global_directory_does_not_expose_link_token(client):
    """15. Security Hygiene: GET /candidates and /application-links/submissions strictly do NOT return link_token."""
    cand = create_candidate_helper(client, name="Token Leak Guard")
    link_id = cand["link_id"]

    # 1. Check GET /api/v1/candidates
    res1 = client.get(f"/api/v1/candidates?link_id={link_id}")
    assert res1.status_code == 200
    items1 = res1.json()["items"]
    assert len(items1) >= 1
    for item in items1:
        assert "link_token" not in item, "Security Violation: link_token exposed in /api/v1/candidates"
        # Confirm safe fields are present
        assert "id" in item
        assert "link_id" in item
        assert "link_title" in item
        assert "full_name" in item

    # 2. Check alias GET /api/v1/application-links/submissions
    res2 = client.get(f"/api/v1/application-links/submissions?link_id={link_id}")
    assert res2.status_code == 200
    items2 = res2.json()["items"]
    assert len(items2) >= 1
    for item in items2:
        assert "link_token" not in item, "Security Violation: link_token exposed in /api/v1/application-links/submissions"
        assert "id" in item
        assert "link_id" in item
        assert "link_title" in item

