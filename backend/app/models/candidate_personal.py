from sqlalchemy import Column, BigInteger, String, Date, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class CandidatePersonal(Base):
    __tablename__ = "candidate_personal"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    application_id = Column(
        BigInteger,
        ForeignKey("candidate_applications.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True
    )
    full_name = Column(String(255), nullable=True, default=None)
    mobile_number = Column(String(20), unique=True, nullable=True, index=True)
    date_of_birth = Column(Date, nullable=True)
    gender = Column(String(20), nullable=True)  # male, female, other
    profile_photo_path = Column(String(500), nullable=True)
    selfie_verification_status = Column(String(50), nullable=False, default="pending")
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    # Relationship
    application = relationship("CandidateApplication", back_populates="personal")
