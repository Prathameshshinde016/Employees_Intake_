from sqlalchemy import Column, BigInteger, String, Integer, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class CandidateApplication(Base):
    __tablename__ = "candidate_applications"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    application_link_id = Column(
        BigInteger,
        ForeignKey("application_links.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    parent_link_id = Column(
        BigInteger,
        ForeignKey("application_links.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    session_token = Column(String(64), unique=True, nullable=True, index=True)
    selected_language = Column(String(10), nullable=False, default="en")
    current_step = Column(Integer, nullable=False, default=4)
    status = Column(String(20), nullable=False, default="submitted", index=True)
    reference_number = Column(String(32), unique=True, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    submitted_at = Column(DateTime, nullable=True)

    # Relationships
    application_link = relationship(
        "ApplicationLink",
        foreign_keys=[application_link_id],
        back_populates="applications"
    )
    parent_link = relationship(
        "ApplicationLink",
        foreign_keys=[parent_link_id],
        back_populates="child_applications"
    )
    personal = relationship(
        "CandidatePersonal",
        back_populates="application",
        uselist=False,
        cascade="all, delete-orphan"
    )
    address = relationship(
        "CandidateAddress",
        back_populates="application",
        uselist=False,
        cascade="all, delete-orphan"
    )
    document_readiness = relationship(
        "CandidateDocumentReadiness",
        back_populates="application",
        uselist=False,
        cascade="all, delete-orphan"
    )
    job_preferences = relationship(
        "CandidateJobPreference",
        back_populates="application",
        cascade="all, delete-orphan"
    )
