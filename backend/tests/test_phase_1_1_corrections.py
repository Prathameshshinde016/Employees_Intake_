import secrets
from datetime import date
import pytest
from app.models import (
    ApplicationLink,
    CandidateApplication,
    CandidatePersonal,
    CandidateAddress,
    CandidateDocumentReadiness,
    CandidateJobPreference,
)


def test_draft_candidate_personal_with_null_fullname(db_session):
    """TEST 1: A draft candidate_personal record can exist with full_name = NULL."""
    token = f"token_null_name_{secrets.token_hex(16)}"
    link = ApplicationLink(token=token, status="active")
    db_session.add(link)
    db_session.flush()

    app = CandidateApplication(
        application_link_id=link.id,
        selected_language="en",
        current_step=1,
        status="draft"
    )
    db_session.add(app)
    db_session.flush()

    # Draft personal record with full_name = None
    personal = CandidatePersonal(
        application_id=app.id,
        full_name=None,
        date_of_birth=None,
        gender=None,
        profile_photo_path=None,
        selfie_verification_status="pending"
    )
    db_session.add(personal)
    db_session.flush()

    db_session.expire(personal)
    queried = db_session.query(CandidatePersonal).filter_by(id=personal.id).first()
    assert queried is not None
    assert queried.full_name is None
    assert queried.selfie_verification_status == "pending"


def test_candidate_document_readiness_with_null_values(db_session):
    """TEST 2: candidate_document_readiness can contain has_pan_card = NULL and has_active_bank_account = NULL (unanswered draft)."""
    token = f"token_null_docs_{secrets.token_hex(16)}"
    link = ApplicationLink(token=token, status="active")
    db_session.add(link)
    db_session.flush()

    app = CandidateApplication(
        application_link_id=link.id,
        selected_language="hi",
        current_step=1,
        status="draft"
    )
    db_session.add(app)
    db_session.flush()

    # Document readiness with None (unanswered)
    docs = CandidateDocumentReadiness(
        application_id=app.id,
        has_pan_card=None,
        has_active_bank_account=None
    )
    db_session.add(docs)
    db_session.flush()

    db_session.expire(docs)
    queried = db_session.query(CandidateDocumentReadiness).filter_by(id=docs.id).first()
    assert queried is not None
    assert queried.has_pan_card is None
    assert queried.has_active_bank_account is None


def test_document_readiness_true_values(db_session):
    """TEST 3: TRUE remains TRUE."""
    token = f"token_true_docs_{secrets.token_hex(16)}"
    link = ApplicationLink(token=token, status="active")
    db_session.add(link)
    db_session.flush()

    app = CandidateApplication(
        application_link_id=link.id,
        selected_language="ta",
        current_step=2,
        status="draft"
    )
    db_session.add(app)
    db_session.flush()

    docs = CandidateDocumentReadiness(
        application_id=app.id,
        has_pan_card=True,
        has_active_bank_account=True
    )
    db_session.add(docs)
    db_session.flush()

    db_session.expire(docs)
    queried = db_session.query(CandidateDocumentReadiness).filter_by(id=docs.id).first()
    assert queried is not None
    assert queried.has_pan_card is True
    assert queried.has_active_bank_account is True


def test_document_readiness_false_values(db_session):
    """TEST 4: FALSE remains FALSE."""
    token = f"token_false_docs_{secrets.token_hex(16)}"
    link = ApplicationLink(token=token, status="active")
    db_session.add(link)
    db_session.flush()

    app = CandidateApplication(
        application_link_id=link.id,
        selected_language="te",
        current_step=2,
        status="draft"
    )
    db_session.add(app)
    db_session.flush()

    docs = CandidateDocumentReadiness(
        application_id=app.id,
        has_pan_card=False,
        has_active_bank_account=False
    )
    db_session.add(docs)
    db_session.flush()

    db_session.expire(docs)
    queried = db_session.query(CandidateDocumentReadiness).filter_by(id=docs.id).first()
    assert queried is not None
    assert queried.has_pan_card is False
    assert queried.has_active_bank_account is False


def test_foreign_keys_and_relationships_intact(db_session):
    """TEST 5: Existing foreign keys and relationships still work with draft/nullable fields."""
    token = f"token_rel_test_{secrets.token_hex(16)}"
    link = ApplicationLink(token=token, status="active")
    db_session.add(link)
    db_session.flush()

    app = CandidateApplication(
        application_link_id=link.id,
        selected_language="mr",
        current_step=1,
        status="draft"
    )
    db_session.add(app)
    db_session.flush()

    # Add child models with nullable draft states
    personal = CandidatePersonal(application_id=app.id, full_name=None)
    address = CandidateAddress(application_id=app.id, city="Pune", permanent_same_as_present=True)
    docs = CandidateDocumentReadiness(application_id=app.id, has_pan_card=None, has_active_bank_account=True)
    pref = CandidateJobPreference(application_id=app.id, job_role="WAREHOUSE_GENERAL_HELPER")

    db_session.add_all([personal, address, docs, pref])
    db_session.flush()

    db_session.expire_all()
    queried_app = db_session.query(CandidateApplication).filter_by(id=app.id).first()

    assert queried_app is not None
    assert queried_app.application_link.token == token
    assert queried_app.personal.full_name is None
    assert queried_app.address.city == "Pune"
    assert queried_app.document_readiness.has_pan_card is None
    assert queried_app.document_readiness.has_active_bank_account is True
    assert len(queried_app.job_preferences) == 1
    assert queried_app.job_preferences[0].job_role == "WAREHOUSE_GENERAL_HELPER"
