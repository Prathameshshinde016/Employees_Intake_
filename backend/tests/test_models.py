import secrets
from datetime import date
import pytest
from sqlalchemy import inspect
from app.models import (
    ApplicationLink,
    CandidateApplication,
    CandidatePersonal,
    CandidateAddress,
    CandidateDocumentReadiness,
    CandidateJobPreference,
)


def test_tables_exist_in_database(db_session):
    inspector = inspect(db_session.bind)
    tables = inspector.get_table_names()

    required_tables = [
        "application_links",
        "candidate_applications",
        "candidate_personal",
        "candidate_address",
        "candidate_document_readiness",
        "candidate_job_preferences",
    ]

    for table in required_tables:
        assert table in tables, f"Table {table} missing from database"


def test_models_crud_and_relationships(db_session):
    # 1. Create an ApplicationLink with unique token
    test_token = f"test_token_{secrets.token_hex(16)}"
    link = ApplicationLink(
        token=test_token,
        status="active",
        created_by="system_test"
    )
    db_session.add(link)
    db_session.flush()

    assert link.id is not None
    assert link.token == test_token

    # 2. Create CandidateApplication (1:1 with ApplicationLink)
    application = CandidateApplication(
        application_link_id=link.id,
        selected_language="en",
        current_step=1,
        status="draft"
    )
    db_session.add(application)
    db_session.flush()

    assert application.id is not None
    assert application.application_link.token == test_token

    # 3. Create CandidatePersonal (1:1 with CandidateApplication)
    personal = CandidatePersonal(
        application_id=application.id,
        full_name="Aarav Sharma",
        date_of_birth=date(1995, 5, 12),
        gender="male",
        profile_photo_path="/uploads/test_photo.jpg",
        selfie_verification_status="pending"
    )
    db_session.add(personal)

    # 4. Create CandidateAddress (1:1 with CandidateApplication)
    address = CandidateAddress(
        application_id=application.id,
        present_address="123 Sector 4",
        current_pincode="110001",
        city="New Delhi",
        state="Delhi",
        permanent_address="123 Sector 4",
        permanent_same_as_present=True
    )
    db_session.add(address)

    # 5. Create CandidateDocumentReadiness (1:1 with CandidateApplication)
    doc_readiness = CandidateDocumentReadiness(
        application_id=application.id,
        has_pan_card=True,
        has_active_bank_account=True
    )
    db_session.add(doc_readiness)

    # 6. Create CandidateJobPreferences (1:N with CandidateApplication)
    pref1 = CandidateJobPreference(
        application_id=application.id,
        job_role="SECURITY_GUARD"
    )
    pref2 = CandidateJobPreference(
        application_id=application.id,
        job_role="DRIVER"
    )
    db_session.add_all([pref1, pref2])
    db_session.flush()

    # Query back application and verify all relationships
    db_session.expire_all()
    queried_app = db_session.query(CandidateApplication).filter_by(id=application.id).first()

    assert queried_app is not None
    assert queried_app.personal.full_name == "Aarav Sharma"
    assert queried_app.personal.gender == "male"
    assert queried_app.address.city == "New Delhi"
    assert queried_app.document_readiness.has_pan_card is True
    assert len(queried_app.job_preferences) == 2
    roles = {jp.job_role for jp in queried_app.job_preferences}
    assert roles == {"SECURITY_GUARD", "DRIVER"}
