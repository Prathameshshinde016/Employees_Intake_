from sqlalchemy import Column, BigInteger, String, DateTime, ForeignKey, UniqueConstraint, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class CandidateJobPreference(Base):
    __tablename__ = "candidate_job_preferences"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    application_id = Column(
        BigInteger,
        ForeignKey("candidate_applications.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    job_role = Column(String(50), nullable=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())

    __table_args__ = (
        UniqueConstraint("application_id", "job_role", name="uq_app_job_role"),
    )

    # Relationship
    application = relationship("CandidateApplication", back_populates="job_preferences")
