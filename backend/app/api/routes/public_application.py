from typing import Optional, List
from fastapi import APIRouter, Depends, File, UploadFile, Query, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.dependencies.database import get_db
from app.schemas.public_application import (
    PublicApplicationResponse,
    PublicCampaignItem,
    LanguageUpdateRequest,
    CandidatePersonalUpdateRequest,
    CandidateAddressUpdateRequest,
    CandidateDocumentReadinessUpdateRequest,
    CandidateJobPreferencesUpdateRequest,
    PhotoUploadResponse,
    ApplicationSubmitResponse,
    CompleteApplicationSubmitRequest
)
from app.services.application_link_service import ApplicationLinkService

router = APIRouter(prefix="/public/applications", tags=["Public Candidate Application"])
campaigns_router = APIRouter(prefix="/public/campaigns", tags=["Public Candidate Application"])


@router.get(
    "/campaigns",
    response_model=List[PublicCampaignItem],
    status_code=status.HTTP_200_OK,
    summary="List all active recruitment campaigns available for intake"
)
@router.get(
    "/available-campaigns",
    response_model=List[PublicCampaignItem],
    status_code=status.HTTP_200_OK,
    summary="List all active recruitment campaigns available for intake"
)
@campaigns_router.get(
    "",
    response_model=List[PublicCampaignItem],
    status_code=status.HTTP_200_OK,
    summary="List all active recruitment campaigns available for intake"
)
def get_public_campaigns(
    db: Session = Depends(get_db)
):
    """
    Public endpoint to fetch active recruitment campaigns from MySQL database.
    Returns campaigns with their active application link tokens.
    """
    service = ApplicationLinkService(db)
    return service.get_available_campaigns()


@router.post(
    "/{token}/session",
    status_code=status.HTTP_200_OK,
    summary="Initialize or resolve independent candidate registration session"
)
@router.post(
    "/resolve-session/{token}",
    status_code=status.HTTP_200_OK,
    summary="Initialize or resolve independent candidate registration session"
)
def resolve_candidate_session(
    token: str,
    db: Session = Depends(get_db)
):
    """
    Initializes a fresh, isolated candidate session for multi-use QR codes
    or resolves existing session state while enforcing active campaign status.
    """
    service = ApplicationLinkService(db)
    return service.resolve_application_session(token)


@router.post(
    "/{token}/submit",
    response_model=ApplicationSubmitResponse,
    status_code=status.HTTP_200_OK,
    summary="Final submission of candidate application"
)
def submit_application(
    token: str,
    payload: Optional[CompleteApplicationSubmitRequest] = None,
    db: Session = Depends(get_db)
):
    """
    Final authoritative candidate application submission.
    - Validates token, status, and expiration server-side.
    - Atomic transaction: comprehensive Step 1-4 validation.
    - Saves all candidate information in a single database transaction.
    - Rollbacks completely if any validation fails (no partial records).
    - Generates unique reference number (APP-XXXXXXXX) and records submission timestamp.
    """
    service = ApplicationLinkService(db)
    return service.submit_application(token, payload)



@router.get(
    "/{token}",
    response_model=PublicApplicationResponse,
    status_code=status.HTTP_200_OK,
    summary="Validate token and retrieve public candidate application state"
)
def get_public_application(
    token: str,
    db: Session = Depends(get_db)
):
    """
    Public candidate application initialization endpoint.
    - Validates token, status, and expiration.
    - Idempotently creates or returns the 1:1 CandidateApplication.
    - Restores existing personal identity data for resuming Step 1.
    - Does not expose sensitive candidate data or database primary keys.
    """
    service = ApplicationLinkService(db)
    return service.get_public_application(token)


@router.patch(
    "/{token}/language",
    response_model=PublicApplicationResponse,
    status_code=status.HTTP_200_OK,
    summary="Update candidate selected language"
)
def update_application_language(
    token: str,
    payload: LanguageUpdateRequest,
    db: Session = Depends(get_db)
):
    """
    Updates the candidate's selected language.
    - Token validated server-side.
    - Only supported 8 language codes accepted (en, hi, ta, te, bn, mr, gu, kn).
    - Updates only selected_language; preserves current_step and draft status.
    """
    service = ApplicationLinkService(db)
    return service.update_selected_language(token, payload.language.value)


@router.patch(
    "/{token}/personal",
    response_model=PublicApplicationResponse,
    status_code=status.HTTP_200_OK,
    summary="Update Step 1: Personal Identity details"
)
def update_personal_details(
    token: str,
    payload: CandidatePersonalUpdateRequest,
    db: Session = Depends(get_db)
):
    """
    Saves Step 1: Personal Identity details (draft/autosave enabled).
    - Validates token server-side.
    - Validates age >= 18 and prevents future DOB.
    - Trims whitespace and preserves name.
    - Does not modify current_step or status.
    """
    service = ApplicationLinkService(db)
    fields_set = payload.model_fields_set
    gender_value = payload.gender.value if payload.gender else None
    return service.update_personal_details(
        token=token,
        full_name=payload.full_name,
        mobile_number=payload.mobile_number,
        date_of_birth=payload.date_of_birth,
        gender=gender_value,
        profile_photo_path=payload.profile_photo_path,
        fields_set=fields_set
    )


@router.patch(
    "/{token}/address",
    response_model=PublicApplicationResponse,
    status_code=status.HTTP_200_OK,
    summary="Update Step 2: Address & Location details"
)
def update_address_details(
    token: str,
    payload: CandidateAddressUpdateRequest,
    db: Session = Depends(get_db)
):
    """
    Saves Step 2: Address & Location details (draft/autosave enabled).
    - Validates token, status, and expiration server-side.
    - Validates 6-digit PIN code format when provided.
    - Trims whitespace and preserves entered address fields.
    - Manages permanent_same_as_present logic.
    - Preserves current_step = 1 and status = draft.
    """
    service = ApplicationLinkService(db)
    fields_set = payload.model_fields_set
    return service.update_address_details(
        token=token,
        present_address=payload.present_address,
        current_pincode=payload.current_pincode,
        city=payload.city,
        state=payload.state,
        permanent_address=payload.permanent_address,
        permanent_same_as_present=payload.permanent_same_as_present,
        fields_set=fields_set
    )


@router.patch(
    "/{token}/document-readiness",
    response_model=PublicApplicationResponse,
    status_code=status.HTTP_200_OK,
    summary="Update Step 3: Document Readiness details"
)
def update_document_readiness_details(
    token: str,
    payload: CandidateDocumentReadinessUpdateRequest,
    db: Session = Depends(get_db)
):
    """
    Saves Step 3: Document Readiness details (three-state: NULL / TRUE / FALSE).
    - Validates token, status, and expiration server-side.
    - Preserves current_step = 1 and status = draft.
    - Supports partial updates without overwriting untouched fields.
    """
    service = ApplicationLinkService(db)
    fields_set = payload.model_fields_set
    update_pan = "has_pan_card" in fields_set
    update_bank = "has_active_bank_account" in fields_set

    return service.update_document_readiness_details(
        token=token,
        has_pan_card=payload.has_pan_card,
        has_active_bank_account=payload.has_active_bank_account,
        update_pan=update_pan,
        update_bank=update_bank
    )


@router.patch(
    "/{token}/job-preferences",
    response_model=PublicApplicationResponse,
    status_code=status.HTTP_200_OK,
    summary="Update Step 4: Job Preferences"
)
def update_job_preferences_details(
    token: str,
    payload: CandidateJobPreferencesUpdateRequest,
    complete: bool = Query(False),
    db: Session = Depends(get_db)
):
    """
    Saves Step 4: Job Preferences.
    - Validates token, status, and expiration server-side.
    - Validates allowed job role values.
    - Safely replaces existing job preference selection.
    - Preserves current_step = 1 and status = draft.
    - Supports draft autosave (allows empty selection) and completion validation.
    """
    service = ApplicationLinkService(db)
    roles_str = [r.value for r in payload.job_roles]
    is_complete = complete or (payload.validate_completion is True)
    return service.update_job_preferences_details(
        token=token,
        job_roles=roles_str,
        validate_completion=is_complete
    )




@router.post(
    "/{token}/photo",
    response_model=PhotoUploadResponse,
    status_code=status.HTTP_200_OK,
    summary="Upload profile photo / live selfie"
)
async def upload_profile_photo(
    token: str,
    file: Optional[UploadFile] = File(None),
    photo: Optional[UploadFile] = File(None),
    profile_photo: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db)
):
    """
    Uploads a profile photo / live selfie.
    - Validates token, status, and expiration.
    - Validates MIME type (image/jpeg, image/png, image/webp).
    - Validates max file size (5MB).
    - Accepts multipart form-data under 'file', 'photo', or 'profile_photo'.
    - Generates server-side secure filename and stores file reference.
    """
    target_file = file or photo or profile_photo
    if not target_file:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=[{"type": "missing", "loc": ["body", "file"], "msg": "Field required", "input": None}]
        )
    service = ApplicationLinkService(db)
    return await service.upload_profile_photo(token, target_file)


@router.get(
    "/{token}/photo",
    status_code=status.HTTP_200_OK,
    summary="Securely retrieve candidate profile photo"
)
def get_profile_photo(
    token: str,
    filename: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """
    Securely retrieves candidate profile photo.
    - Validates token, status, and expiration.
    - Returns image with Cache-Control: private, no-store.
    - Rejects path traversal and missing files.
    """
    service = ApplicationLinkService(db)
    file_path, media_type = service.get_profile_photo(token, filename)
    return FileResponse(
        path=file_path,
        media_type=media_type,
        headers={"Cache-Control": "private, no-store"}
    )

