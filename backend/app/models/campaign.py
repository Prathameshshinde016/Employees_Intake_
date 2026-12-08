from sqlalchemy import Column, BigInteger, String, Text, Boolean, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class RecruitmentCampaign(Base):
    __tablename__ = "recruitment_campaigns"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    title = Column(String(255), nullable=False)
    purpose = Column(String(255), nullable=True)
    description = Column(Text, nullable=True)
    status = Column(String(20), nullable=False, default="active", index=True)
    created_by = Column(String(100), nullable=True, default="recruiter_portal")
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    links = relationship("ApplicationLink", back_populates="campaign")
    candidates = relationship("Candidate", back_populates="campaign")


class RegistrationToken(Base):
    __tablename__ = "registration_tokens"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    link_id = Column(BigInteger, ForeignKey("application_links.id", ondelete="CASCADE"), nullable=False, index=True)
    token = Column(String(64), unique=True, nullable=False, index=True)
    token_type = Column(String(30), nullable=False, default="campaign")
    readable_path = Column(String(255), nullable=True)
    is_used = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    expires_at = Column(DateTime, nullable=True)

    link = relationship("ApplicationLink", back_populates="registration_tokens")


class CampaignQRCode(Base):
    __tablename__ = "campaign_qr_codes"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    link_id = Column(BigInteger, ForeignKey("application_links.id", ondelete="CASCADE"), nullable=False, index=True)
    candidate_id = Column(BigInteger, ForeignKey("candidates.id", ondelete="SET NULL"), nullable=True, index=True)
    qr_type = Column(String(30), nullable=False, default="campaign")
    target_url = Column(String(500), nullable=False)
    qr_code_svg = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())

    link = relationship("ApplicationLink", back_populates="qr_codes")
    candidate = relationship("Candidate", back_populates="qr_codes")
