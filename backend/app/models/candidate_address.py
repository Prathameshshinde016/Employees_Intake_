from sqlalchemy import Column, BigInteger, String, Text, Boolean, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class CandidateAddress(Base):
    __tablename__ = "candidate_address"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    application_id = Column(
        BigInteger,
        ForeignKey("candidate_applications.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True
    )
    present_address = Column(Text, nullable=True)
    current_pincode = Column(String(10), nullable=True)
    city = Column(String(100), nullable=True)
    state = Column(String(100), nullable=True)
    permanent_address = Column(Text, nullable=True)
    permanent_same_as_present = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    # Relationship
    application = relationship("CandidateApplication", back_populates="address")
