from app.core.database import Base
from app.models.application_link import ApplicationLink
from app.models.candidate_application import CandidateApplication
from app.models.candidate_personal import CandidatePersonal
from app.models.candidate_address import CandidateAddress
from app.models.candidate_document_readiness import CandidateDocumentReadiness
from app.models.candidate_job_preference import CandidateJobPreference

# 18-Table Production Models
from app.models.auth import AdminUser, UserRole, LoginSession
from app.models.campaign import RecruitmentCampaign, RegistrationToken, CampaignQRCode
from app.models.candidate import (
    Candidate,
    CandidatePersonalDetail,
    CandidateContactDetail,
    CandidateAddressDetail,
    CandidateEducation,
    CandidateEmployment,
    CandidateDocument,
    CandidateBankDetail,
    RegistrationSubmission,
    RegistrationVerification,
    AuditLog,
)

__all__ = [
    "Base",
    "ApplicationLink",
    "CandidateApplication",
    "CandidatePersonal",
    "CandidateAddress",
    "CandidateDocumentReadiness",
    "CandidateJobPreference",
    "AdminUser",
    "UserRole",
    "LoginSession",
    "RecruitmentCampaign",
    "RegistrationToken",
    "CampaignQRCode",
    "Candidate",
    "CandidatePersonalDetail",
    "CandidateContactDetail",
    "CandidateAddressDetail",
    "CandidateEducation",
    "CandidateEmployment",
    "CandidateDocument",
    "CandidateBankDetail",
    "RegistrationSubmission",
    "RegistrationVerification",
    "AuditLog",
]
