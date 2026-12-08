from typing import Optional
from fastapi import APIRouter, Depends, Query, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.dependencies.database import get_db
from app.models.candidate_application import CandidateApplication
from app.schemas.application_link import CandidateListResponse
from app.services.application_link_service import ApplicationLinkService

router = APIRouter(prefix="/candidates", tags=["Candidates"])


class CandidateStatusUpdateRequest(BaseModel):
    status: str


@router.get(
    "",
    response_model=CandidateListResponse,
    summary="List all candidates globally for the management directory"
)
def list_candidates(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None, description="Search by name, mobile, or reference number"),
    status: Optional[str] = Query(None, description="Filter by status (all, submitted, callback, accepted, rejected)"),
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
    Returns a paginated list of candidates across all links for the global directory.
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


@router.patch(
    "/{candidate_id}/status",
    summary="Update candidate status (e.g. callback, accepted, rejected, submitted)"
)
def update_candidate_status(
    candidate_id: int,
    payload: CandidateStatusUpdateRequest,
    db: Session = Depends(get_db)
):
    """
    Updates the candidate application status directly in the database.
    """
    app = db.query(CandidateApplication).filter(CandidateApplication.id == candidate_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Candidate not found")
    app.status = payload.status.strip().lower()
    db.commit()
    db.refresh(app)
    return {"id": app.id, "status": app.status}

