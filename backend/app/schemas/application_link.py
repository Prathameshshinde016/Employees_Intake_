from datetime import datetime, date
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, ConfigDict


class ApplicationLinkCreateRequest(BaseModel):
    title: Optional[str] = None
    campaign_id: Optional[int] = None
    expires_at: Optional[datetime] = None
    created_by: Optional[str] = None
    is_multi_use: Optional[bool] = True


class UpdateLinkStatusRequest(BaseModel):
    status: str


class UpdateLinkStatusResponse(BaseModel):
    success: bool
    id: int
    status: str
    message: str

    model_config = ConfigDict(from_attributes=True)


class ApplicationLinkCreateResponse(BaseModel):
    id: int
    application_link: str
    token: str
    title: Optional[str] = None
    status: str
    is_multi_use: bool = True
    created_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class ApplicationLinkItem(BaseModel):
    id: int
    token: str
    title: Optional[str] = None
    status: str
    is_multi_use: bool = True
    created_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    created_by: Optional[str] = None
    application_link: Optional[str] = None
    total_submissions: int = 0
    total_drafts: int = 0
    total_applicants: int = 0

    model_config = ConfigDict(from_attributes=True)


class ApplicationLinkListResponse(BaseModel):
    items: List[ApplicationLinkItem]
    total: int


class CandidateSubmissionSummary(BaseModel):
    id: int
    reference_number: Optional[str] = None
    status: str
    current_step: int
    selected_language: str
    created_at: datetime
    submitted_at: Optional[datetime] = None
    # Quick applicant identity preview
    full_name: Optional[str] = None
    mobile_number: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    profile_photo_path: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    job_roles: List[str] = []
    registration_token: Optional[str] = None
    registration_url: Optional[str] = None
    qr_code_url: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class CandidateDirectorySummary(BaseModel):
    id: int
    reference_number: Optional[str] = None
    status: str
    current_step: int
    selected_language: str
    created_at: datetime
    submitted_at: Optional[datetime] = None
    # Applicant identity preview
    full_name: Optional[str] = None
    mobile_number: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    profile_photo_path: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    job_roles: List[str] = []
    registration_token: Optional[str] = None
    registration_url: Optional[str] = None
    qr_code_url: Optional[str] = None
    # Document readiness indicators
    has_pan_card: Optional[bool] = None
    has_active_bank_account: Optional[bool] = None
    # Source application link info (strictly no bearer link_token)
    link_id: Optional[int] = None
    link_title: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class CandidateListResponse(BaseModel):
    items: List[CandidateDirectorySummary]
    total: int
    skip: int
    limit: int


class LinkSubmissionsResponse(BaseModel):
    link: ApplicationLinkItem
    submissions: List[CandidateSubmissionSummary]


class CandidateFullDetailResponse(BaseModel):
    id: int
    reference_number: Optional[str] = None
    status: str
    current_step: int
    selected_language: str
    created_at: datetime
    updated_at: datetime
    submitted_at: Optional[datetime] = None
    link_id: int
    link_token: str
    link_title: Optional[str] = None
    registration_token: Optional[str] = None
    registration_url: Optional[str] = None
    qr_code_url: Optional[str] = None

    personal: Optional[Dict[str, Any]] = None
    address: Optional[Dict[str, Any]] = None
    document_readiness: Optional[Dict[str, Any]] = None
    job_preferences: List[str] = []

    model_config = ConfigDict(from_attributes=True)
