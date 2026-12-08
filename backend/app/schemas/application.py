from datetime import date, datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict
from app.schemas.enums import (
    LanguageEnum,
    ApplicationStatusEnum,
    LinkStatusEnum,
    GenderEnum,
    JobRoleEnum,
    SelfieVerificationStatusEnum
)


# Application Link Schemas
class ApplicationLinkBase(BaseModel):
    token: str
    status: LinkStatusEnum = LinkStatusEnum.ACTIVE
    expires_at: Optional[datetime] = None
    created_by: Optional[str] = None


class ApplicationLinkCreate(BaseModel):
    expires_at: Optional[datetime] = None
    created_by: Optional[str] = None


class ApplicationLinkResponse(ApplicationLinkBase):
    id: int
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


# Candidate Personal Schemas
class CandidatePersonalBase(BaseModel):
    full_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[GenderEnum] = None
    profile_photo_path: Optional[str] = None
    selfie_verification_status: SelfieVerificationStatusEnum = SelfieVerificationStatusEnum.PENDING


class CandidatePersonalResponse(CandidatePersonalBase):
    id: int
    application_id: int
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)


# Candidate Address Schemas
class CandidateAddressBase(BaseModel):
    present_address: Optional[str] = None
    current_pincode: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    permanent_address: Optional[str] = None
    permanent_same_as_present: bool = False


class CandidateAddressResponse(CandidateAddressBase):
    id: int
    application_id: int
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)


# Candidate Document Readiness Schemas
class CandidateDocumentReadinessBase(BaseModel):
    has_pan_card: Optional[bool] = None
    has_active_bank_account: Optional[bool] = None


class CandidateDocumentReadinessResponse(CandidateDocumentReadinessBase):
    id: int
    application_id: int
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)


# Candidate Job Preferences Schemas
class CandidateJobPreferenceBase(BaseModel):
    job_role: JobRoleEnum


class CandidateJobPreferenceResponse(CandidateJobPreferenceBase):
    id: int
    application_id: int
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


# Candidate Application Overview / Detail Schemas
class CandidateApplicationBase(BaseModel):
    selected_language: LanguageEnum = LanguageEnum.EN
    current_step: int = 1
    status: ApplicationStatusEnum = ApplicationStatusEnum.DRAFT


class CandidateApplicationResponse(CandidateApplicationBase):
    id: int
    application_link_id: int
    created_at: datetime
    updated_at: datetime
    submitted_at: Optional[datetime] = None
    personal: Optional[CandidatePersonalResponse] = None
    address: Optional[CandidateAddressResponse] = None
    document_readiness: Optional[CandidateDocumentReadinessResponse] = None
    job_preferences: List[CandidateJobPreferenceResponse] = []
    model_config = ConfigDict(from_attributes=True)
