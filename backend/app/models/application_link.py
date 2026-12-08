import secrets
from sqlalchemy import Column, BigInteger, String, DateTime, Boolean, ForeignKey, func
from sqlalchemy.orm import relationship
from app.core.database import Base


def generate_secure_token() -> str:
    """Generate a secure, non-sequential URL-safe token."""
    return secrets.token_urlsafe(32)


class ApplicationLink(Base):
    __tablename__ = "application_links"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    campaign_id = Column(BigInteger, ForeignKey("recruitment_campaigns.id", ondelete="SET NULL"), unique=True, nullable=True, index=True)
    token = Column(String(64), unique=True, index=True, nullable=False, default=generate_secure_token)
    readable_slug = Column(String(255), nullable=True)
    status = Column(String(20), nullable=False, default="active", index=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    expires_at = Column(DateTime, nullable=True)
    created_by = Column(String(100), nullable=True)

    title = Column(String(255), nullable=True)
    is_multi_use = Column(Boolean, nullable=False, default=True)

    # Relationship to RecruitmentCampaign
    campaign = relationship("RecruitmentCampaign", back_populates="links")

    # Tokens and QR codes
    registration_tokens = relationship("RegistrationToken", back_populates="link", cascade="all, delete-orphan")
    qr_codes = relationship("CampaignQRCode", back_populates="link", cascade="all, delete-orphan")

    # Relationship to new Candidate model
    candidates = relationship("Candidate", back_populates="link")

    # 1:N relationship with CandidateApplications
    applications = relationship(
        "CandidateApplication",
        foreign_keys="CandidateApplication.application_link_id",
        back_populates="application_link",
        cascade="all, delete-orphan"
    )
    # Legacy 1:N relationship with applications submitted through this link as parent
    child_applications = relationship(
        "CandidateApplication",
        foreign_keys="CandidateApplication.parent_link_id",
        back_populates="parent_link"
    )

    @property
    def application(self):
        return self.applications[0] if self.applications else None
