from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.dependencies.database import get_db
from app.schemas.application_link import (
    ApplicationLinkCreateRequest,
    ApplicationLinkCreateResponse,
    ApplicationLinkListResponse,
    CandidateListResponse,
    LinkSubmissionsResponse,
    CandidateFullDetailResponse,
    UpdateLinkStatusRequest,
    UpdateLinkStatusResponse,
)
from app.services.application_link_service import ApplicationLinkService

router = APIRouter(prefix="/application-links", tags=["Application Links"])


@router.post(
    "",
    response_model=ApplicationLinkCreateResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a secure shareable application link"
)
def create_application_link(
    payload: Optional[ApplicationLinkCreateRequest] = None,
    db: Session = Depends(get_db)
):
    """
    Generate a new intake/application link with an optional custom title,
    expiration, and multi-candidate configuration.
    """
    service = ApplicationLinkService(db)
    raw_title = payload.title if payload else None
    title = raw_title.strip() if raw_title else "General Intake Drive"
    campaign_id = payload.campaign_id if payload else None
    expires_at = payload.expires_at if payload else None
    created_by = payload.created_by if payload else "recruiter_portal"
    is_multi_use = payload.is_multi_use if payload and payload.is_multi_use is not None else True

    result = service.create_application_link(
        title=title,
        expires_at=expires_at,
        created_by=created_by,
        is_multi_use=is_multi_use,
        campaign_id=campaign_id
    )
    return result


@router.get(
    "",
    response_model=ApplicationLinkListResponse,
    summary="List all generated application links"
)
def list_application_links(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """
    List all previously created links with submission stats.
    """
    service = ApplicationLinkService(db)
    return service.list_application_links(skip=skip, limit=limit, search=search)


@router.get(
    "/submissions",
    response_model=CandidateListResponse,
    summary="Global candidate directory listing with search and filters"
)
def list_global_candidate_submissions(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None, description="Search by name, mobile, or reference number"),
    status: Optional[str] = Query(None, description="Filter by status (e.g. draft, submitted)"),
    job_role: Optional[str] = Query(None, description="Filter by preferred job role"),
    selected_language: Optional[str] = Query(None, description="Filter by selected language"),
    has_pan_card: Optional[bool] = Query(None, description="Filter by PAN card readiness"),
    has_active_bank_account: Optional[bool] = Query(None, description="Filter by bank account readiness"),
    link_id: Optional[int] = Query(None, description="Filter by source application link ID"),
    sort_by: str = Query("created_at", description="Sort field: created_at or submitted_at"),
    sort_order: str = Query("desc", description="Sort direction: asc or desc"),
    db: Session = Depends(get_db)
):
    """
    Returns a paginated list of candidate submissions across all application links.
    """
    service = ApplicationLinkService(db)
    return service.list_global_candidate_submissions(
        skip=skip,
        limit=limit,
        search=search,
        status=status,
        job_role=job_role,
        selected_language=selected_language,
        has_pan_card=has_pan_card,
        has_active_bank_account=has_active_bank_account,
        link_id=link_id,
        sort_by=sort_by,
        sort_order=sort_order
    )


@router.get(
    "/dashboard-stats",
    summary="Get real-time dashboard analytics directly from MySQL database"
)
def get_dashboard_stats(
    db: Session = Depends(get_db)
):
    """
    Computes real-time dashboard analytics directly from MySQL database:
    - Active Campaigns
    - Completed Submissions
    - Complete Registrations
    - Completion Rate
    - Top Campaigns
    """
    service = ApplicationLinkService(db)
    return service.get_dashboard_stats()


@router.get(
    "/{link_id}",
    response_model=LinkSubmissionsResponse,
    summary="Get application link details and all forms submitted under it"
)
def get_link_submissions(
    link_id: int,
    db: Session = Depends(get_db)
):
    """
    Returns the specific link and all forms filled on this particular link.
    """
    service = ApplicationLinkService(db)
    return service.get_link_submissions(link_id)


@router.delete(
    "/{link_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete an application link and associated records"
)
def delete_application_link(
    link_id: int,
    db: Session = Depends(get_db)
):
    """
    Permanently delete an application link by its ID.
    """
    service = ApplicationLinkService(db)
    service.delete_application_link(link_id)
    return {"success": True, "message": "Campaign link deleted successfully"}


@router.patch(
    "/{link_id}/status",
    response_model=UpdateLinkStatusResponse,
    status_code=status.HTTP_200_OK,
    summary="Update application link and recruitment campaign status"
)
def update_application_link_status(
    link_id: int,
    payload: UpdateLinkStatusRequest,
    db: Session = Depends(get_db)
):
    """
    Update the campaign status to ACTIVE or INACTIVE in MySQL database.
    """
    service = ApplicationLinkService(db)
    return service.update_application_link_status(link_id, payload.status)


@router.get(
    "/submissions/{application_id}",
    response_model=CandidateFullDetailResponse,
    summary="Get full candidate profile and filled form details"
)
def get_candidate_submission_detail(
    application_id: int,
    db: Session = Depends(get_db)
):
    """
    Returns full personal, address, document readiness, and job preferences
    of a candidate submitted under a link.
    """
    service = ApplicationLinkService(db)
    return service.get_candidate_submission_detail(application_id)


@router.post(
    "/resolve-session/{token}",
    summary="Resolve active candidate session token for a link"
)
def resolve_session(
    token: str,
    db: Session = Depends(get_db)
):
    """
    Ensures candidates scanning multi-use QR codes or opening shared links get
    their own isolated session while remaining linked to the master link.
    """
    service = ApplicationLinkService(db)
    return service.resolve_application_session(token)
