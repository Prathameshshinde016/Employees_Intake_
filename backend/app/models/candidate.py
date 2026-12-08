from sqlalchemy import Column, BigInteger, String, Text, Boolean, Date, DateTime, ForeignKey, Integer, Numeric, JSON, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class Candidate(Base):
    __tablename__ = "candidates"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    campaign_id = Column(BigInteger, ForeignKey("recruitment_campaigns.id", ondelete="SET NULL"), nullable=True, index=True)
    link_id = Column(BigInteger, ForeignKey("application_links.id", ondelete="SET NULL"), nullable=True, index=True)
    registration_token = Column(String(64), unique=True, nullable=False, index=True)
    reference_number = Column(String(32), unique=True, nullable=False, index=True)
    selected_language = Column(String(10), nullable=False, default="en")
    current_step = Column(Integer, nullable=False, default=4)
    status = Column(String(20), nullable=False, default="submitted", index=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    submitted_at = Column(DateTime, nullable=False, server_default=func.now())

    campaign = relationship("RecruitmentCampaign", back_populates="candidates")
    link = relationship("ApplicationLink", back_populates="candidates")
    personal_detail = relationship("CandidatePersonalDetail", back_populates="candidate", uselist=False, cascade="all, delete-orphan")
    contact_detail = relationship("CandidateContactDetail", back_populates="candidate", uselist=False, cascade="all, delete-orphan")
    address = relationship("CandidateAddressDetail", back_populates="candidate", uselist=False, cascade="all, delete-orphan")
    education = relationship("CandidateEducation", back_populates="candidate", cascade="all, delete-orphan")
    employment = relationship("CandidateEmployment", back_populates="candidate", cascade="all, delete-orphan")
    documents = relationship("CandidateDocument", back_populates="candidate", cascade="all, delete-orphan")
    bank_detail = relationship("CandidateBankDetail", back_populates="candidate", uselist=False, cascade="all, delete-orphan")
    submissions = relationship("RegistrationSubmission", back_populates="candidate", cascade="all, delete-orphan")
    verification = relationship("RegistrationVerification", back_populates="candidate", uselist=False, cascade="all, delete-orphan")
    qr_codes = relationship("CampaignQRCode", back_populates="candidate")


class CandidatePersonalDetail(Base):
    __tablename__ = "candidate_personal_details"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    candidate_id = Column(BigInteger, ForeignKey("candidates.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=False, index=True)
    date_of_birth = Column(Date, nullable=False)
    gender = Column(String(20), nullable=False)
    profile_photo_path = Column(String(500), nullable=False)
    selfie_verification_status = Column(String(50), nullable=False, default="verified")
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    candidate = relationship("Candidate", back_populates="personal_detail")


class CandidateContactDetail(Base):
    __tablename__ = "candidate_contact_details"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    candidate_id = Column(BigInteger, ForeignKey("candidates.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    mobile_number = Column(String(20), unique=True, nullable=False, index=True)
    email_address = Column(String(255), nullable=True, index=True)
    alternate_mobile_number = Column(String(20), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    candidate = relationship("Candidate", back_populates="contact_detail")


class CandidateAddressDetail(Base):
    __tablename__ = "candidate_addresses"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    candidate_id = Column(BigInteger, ForeignKey("candidates.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    present_address = Column(Text, nullable=False)
    current_pincode = Column(String(10), nullable=False)
    city = Column(String(100), nullable=False)
    state = Column(String(100), nullable=False)
    permanent_address = Column(Text, nullable=False)
    permanent_same_as_present = Column(Boolean, nullable=False, default=False)
    permanent_pincode = Column(String(10), nullable=True)
    permanent_city = Column(String(100), nullable=True)
    permanent_state = Column(String(100), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    candidate = relationship("Candidate", back_populates="address")


class CandidateEducation(Base):
    __tablename__ = "candidate_education"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    candidate_id = Column(BigInteger, ForeignKey("candidates.id", ondelete="CASCADE"), nullable=False, index=True)
    highest_qualification = Column(String(100), nullable=False, default="Secondary School (10th)")
    institution_name = Column(String(255), nullable=True)
    passing_year = Column(Integer, nullable=True)
    board_university = Column(String(255), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    candidate = relationship("Candidate", back_populates="education")


class CandidateEmployment(Base):
    __tablename__ = "candidate_employment"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    candidate_id = Column(BigInteger, ForeignKey("candidates.id", ondelete="CASCADE"), nullable=False, index=True)
    previous_company = Column(String(255), nullable=True)
    job_title = Column(String(100), nullable=True)
    total_experience_years = Column(Numeric(4, 1), nullable=True, default=0.0)
    last_drawn_salary = Column(Numeric(10, 2), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    candidate = relationship("Candidate", back_populates="employment")


class CandidateDocument(Base):
    __tablename__ = "candidate_documents"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    candidate_id = Column(BigInteger, ForeignKey("candidates.id", ondelete="CASCADE"), nullable=False, index=True)
    document_type = Column(String(50), nullable=False)
    document_number = Column(String(100), nullable=True)
    document_path = Column(String(500), nullable=False)
    is_verified = Column(Boolean, nullable=False, default=True)
    verified_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    candidate = relationship("Candidate", back_populates="documents")


class CandidateBankDetail(Base):
    __tablename__ = "candidate_bank_details"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    candidate_id = Column(BigInteger, ForeignKey("candidates.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    has_pan_card = Column(Boolean, nullable=False)
    has_active_bank_account = Column(Boolean, nullable=False)
    bank_name = Column(String(100), nullable=True)
    account_number = Column(String(50), nullable=True)
    ifsc_code = Column(String(20), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    candidate = relationship("Candidate", back_populates="bank_detail")


class RegistrationSubmission(Base):
    __tablename__ = "registration_submissions"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    candidate_id = Column(BigInteger, ForeignKey("candidates.id", ondelete="CASCADE"), nullable=False, index=True)
    link_id = Column(BigInteger, ForeignKey("application_links.id", ondelete="SET NULL"), nullable=True, index=True)
    preferred_job_roles = Column(JSON, nullable=False)
    submission_ip = Column(String(45), nullable=True, default="127.0.0.1")
    user_agent = Column(Text, nullable=True)
    submitted_at = Column(DateTime, nullable=False, server_default=func.now())

    candidate = relationship("Candidate", back_populates="submissions")


class RegistrationVerification(Base):
    __tablename__ = "registration_verification"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    candidate_id = Column(BigInteger, ForeignKey("candidates.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    verification_status = Column(String(30), nullable=False, default="verified")
    verified_by = Column(String(100), nullable=True, default="system_auto_verify")
    remarks = Column(Text, nullable=True)
    verified_at = Column(DateTime, nullable=True, server_default=func.now())
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    candidate = relationship("Candidate", back_populates="verification")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    event_type = Column(String(100), nullable=False, index=True)
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(BigInteger, nullable=True)
    user_id = Column(BigInteger, nullable=True)
    details = Column(JSON, nullable=True)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
