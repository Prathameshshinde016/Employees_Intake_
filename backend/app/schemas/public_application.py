from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, field_validator
from app.schemas.enums import LanguageEnum, GenderEnum, JobRoleEnum


class LanguageUpdateRequest(BaseModel):
    language: LanguageEnum


class CandidatePersonalUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    mobile_number: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[GenderEnum] = None
    profile_photo_path: Optional[str] = None

    @field_validator("full_name")
    @classmethod
    def clean_full_name(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            cleaned = v.strip()
            return cleaned if cleaned else None
        return None

    @field_validator("mobile_number")
    @classmethod
    def validate_mobile(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            import re
            cleaned = re.sub(r"[\s\-\(\)]", "", v.strip())
            if not cleaned:
                return None
            if cleaned.startswith("+91"):
                cleaned = cleaned[3:]
            elif cleaned.startswith("0") and len(cleaned) == 11:
                cleaned = cleaned[1:]
            if not cleaned.isdigit():
                raise ValueError("Mobile number must contain only digits")
            if len(cleaned) != 10 or cleaned[0] not in "6789":
                raise ValueError("Mobile number must be a valid 10-digit Indian mobile number")
            return cleaned
        return None

    @field_validator("date_of_birth")
    @classmethod
    def validate_dob(cls, v: Optional[date]) -> Optional[date]:
        if v is not None:
            today = date.today()
            if v > today:
                raise ValueError("Date of birth cannot be in the future")
            age = today.year - v.year - ((today.month, today.day) < (v.month, v.day))
            if age < 18:
                raise ValueError("Candidate must be 18 years or older")
        return v


class CandidatePersonalPublicResponse(BaseModel):
    full_name: Optional[str] = None
    mobile_number: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    profile_photo_path: Optional[str] = None
    selfie_verification_status: str = "pending"

    model_config = ConfigDict(from_attributes=True)


class CandidateAddressUpdateRequest(BaseModel):
    present_address: Optional[str] = None
    current_pincode: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    permanent_address: Optional[str] = None
    permanent_same_as_present: bool = True

    @field_validator("present_address", "permanent_address", "city", "state")
    @classmethod
    def clean_text(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            cleaned = v.strip()
            return cleaned if cleaned else None
        return None

    @field_validator("current_pincode")
    @classmethod
    def validate_pincode(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            cleaned = v.strip()
            if not cleaned:
                return None
            if not cleaned.isdigit():
                raise ValueError("PIN code must contain only digits")
            if len(cleaned) != 6:
                raise ValueError("PIN code must be exactly 6 digits")
            return cleaned
        return None


class CandidateAddressPublicResponse(BaseModel):
    present_address: Optional[str] = None
    current_pincode: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    permanent_address: Optional[str] = None
    permanent_same_as_present: bool = True

    model_config = ConfigDict(from_attributes=True)


class CandidateDocumentReadinessUpdateRequest(BaseModel):
    has_pan_card: Optional[bool] = None
    has_active_bank_account: Optional[bool] = None


class CandidateDocumentReadinessPublicResponse(BaseModel):
    has_pan_card: Optional[bool] = None
    has_active_bank_account: Optional[bool] = None

    model_config = ConfigDict(from_attributes=True)


class CandidateJobPreferencesUpdateRequest(BaseModel):
    job_roles: list[JobRoleEnum] = []
    validate_completion: Optional[bool] = False


class PublicCampaignItem(BaseModel):
    id: int
    title: str
    purpose: Optional[str] = None
    description: Optional[str] = None
    token: str
    application_link: Optional[str] = None
    status: str = "active"
    created_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    is_multi_use: bool = True

    model_config = ConfigDict(from_attributes=True)


class PublicApplicationResponse(BaseModel):
    valid: bool = True
    token: str
    campaign_id: Optional[int] = None
    campaign_title: Optional[str] = None
    selected_language: str
    current_step: int
    status: str
    reference_number: Optional[str] = None
    submitted_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    parent_token: Optional[str] = None
    is_multi_use: Optional[bool] = None
    personal: Optional[CandidatePersonalPublicResponse] = None
    address: Optional[CandidateAddressPublicResponse] = None
    document_readiness: Optional[CandidateDocumentReadinessPublicResponse] = None
    job_preferences: list[str] = []

    model_config = ConfigDict(from_attributes=True)


class ApplicationSubmitResponse(BaseModel):
    valid: bool = True
    status: str = "submitted"
    reference_number: str
    submitted_at: datetime
    selected_language: str
    session_token: Optional[str] = None
    parent_token: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class CompletePersonalInput(BaseModel):
    full_name: str
    mobile_number: str
    date_of_birth: date
    gender: GenderEnum
    profile_photo_path: str


class CompleteAddressInput(BaseModel):
    present_address: str
    current_pincode: str
    city: str
    state: str
    permanent_address: Optional[str] = None
    permanent_same_as_present: bool = True


class CompleteDocumentReadinessInput(BaseModel):
    has_pan_card: bool
    has_active_bank_account: bool


class CompleteApplicationSubmitRequest(BaseModel):
    selected_language: Optional[str] = "en"
    personal: Optional[CompletePersonalInput] = None
    address: Optional[CompleteAddressInput] = None
    document_readiness: Optional[CompleteDocumentReadinessInput] = None
    job_preferences: Optional[list[JobRoleEnum]] = None


class PhotoUploadResponse(BaseModel):
    profile_photo_path: str
    filename: Optional[str] = None
    message: str = "Photo uploaded successfully"


