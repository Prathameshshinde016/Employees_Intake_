from sqlalchemy import Column, BigInteger, Boolean, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class CandidateDocumentReadiness(Base):
    __tablename__ = "candidate_document_readiness"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    application_id = Column(
        BigInteger,
        ForeignKey("candidate_applications.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True
    )
    has_pan_card = Column(Boolean, nullable=True, default=None)
    has_active_bank_account = Column(Boolean, nullable=True, default=None)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    # Relationship
    application = relationship("CandidateApplication", back_populates="document_readiness")
