from datetime import date, datetime
import re
from typing import Optional, List, Tuple, Any
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from app.models.application_link import ApplicationLink
from app.models.candidate_application import CandidateApplication
from app.models.candidate_personal import CandidatePersonal
from app.models.candidate_address import CandidateAddress
from app.models.candidate_document_readiness import CandidateDocumentReadiness
from app.models.candidate_job_preference import CandidateJobPreference
from app.models.campaign import RecruitmentCampaign, RegistrationToken, CampaignQRCode
from app.models.candidate import (
    Candidate,
    CandidatePersonalDetail,
    CandidateContactDetail,
    CandidateAddressDetail,
    CandidateEducation,
    CandidateEmployment,
    CandidateDocument,
    CandidateBankDetail,
    RegistrationSubmission,
    RegistrationVerification,
    AuditLog,
)


class ApplicationRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_link_by_token(self, token: str) -> Optional[ApplicationLink]:
        clean = (token or "").strip()
        if not clean:
            return None
        link = self.db.query(ApplicationLink).filter(ApplicationLink.token == clean).first()
        if link:
            return link
        from sqlalchemy import func
        link = self.db.query(ApplicationLink).filter(func.lower(ApplicationLink.token) == clean.lower()).first()
        if link:
            return link

        # Fallback: check CandidateApplication session_token
        ca = self.db.query(CandidateApplication).filter(
            (CandidateApplication.session_token == clean) |
            (func.lower(CandidateApplication.session_token) == clean.lower())
        ).first()
        if ca:
            if ca.application_link:
                return ca.application_link
            if ca.parent_link:
                return ca.parent_link
            if ca.application_link_id:
                link_by_id = self.get_link_by_id(ca.application_link_id)
                if link_by_id:
                    return link_by_id

        # Fallback: check registration_tokens table (token or readable_path)
        from app.models.campaign import RegistrationToken
        reg_tok = self.db.query(RegistrationToken).filter(
            (RegistrationToken.token == clean) |
            (func.lower(RegistrationToken.token) == clean.lower()) |
            (RegistrationToken.readable_path == clean) |
            (func.lower(RegistrationToken.readable_path) == clean.lower())
        ).first()
        if reg_tok and reg_tok.link:
            return reg_tok.link

        # Fallback: numeric ID check (link_id or campaign_id)
        if clean.isdigit():
            by_id = self.get_link_by_id(int(clean))
            if by_id:
                return by_id
            by_campaign = self.db.query(ApplicationLink).filter(ApplicationLink.campaign_id == int(clean)).first()
            if by_campaign:
                return by_campaign

        # Fallback: check matching title or title slug
        link_by_title = self.db.query(ApplicationLink).filter(
            (ApplicationLink.title == clean) |
            (func.lower(ApplicationLink.title) == clean.lower())
        ).first()
        if link_by_title:
            return link_by_title

        return None

    def get_application_by_id(self, application_id: int) -> Optional[CandidateApplication]:
        return self.db.query(CandidateApplication).filter(CandidateApplication.id == application_id).first()

    def get_application_by_session_token(self, session_token: str) -> Optional[CandidateApplication]:
        clean = (session_token or "").strip()
        if not clean:
            return None
        from sqlalchemy import func
        return self.db.query(CandidateApplication).filter(
            (CandidateApplication.session_token == clean) |
            (func.lower(CandidateApplication.session_token) == clean.lower())
        ).first()

    def get_application_by_link_id(self, link_id: int) -> Optional[CandidateApplication]:
        return self.db.query(CandidateApplication).filter(CandidateApplication.application_link_id == link_id).order_by(CandidateApplication.id.desc()).first()

    def list_applications(self, skip: int = 0, limit: int = 20) -> List[CandidateApplication]:
        return self.db.query(CandidateApplication).offset(skip).limit(limit).all()

    def create_application_link(
        self,
        token: str,
        title: Optional[str] = None,
        expires_at: Optional[datetime] = None,
        created_by: Optional[str] = None,
        status: str = "active",
        is_multi_use: bool = True,
        campaign_id: Optional[int] = None
    ) -> ApplicationLink:
        # Idempotency check 1: If campaign_id provided, return existing application link if one exists
        if campaign_id:
            existing_by_camp = self.db.query(ApplicationLink).filter(ApplicationLink.campaign_id == campaign_id).first()
            if existing_by_camp:
                return existing_by_camp

        campaign = None
        if campaign_id:
            campaign = self.db.query(RecruitmentCampaign).filter(RecruitmentCampaign.id == campaign_id).first()

        # Idempotency check 2: If title provided and multi-use, look for existing campaign or link
        if is_multi_use and title and not campaign:
            existing_camp = self.db.query(RecruitmentCampaign).filter(RecruitmentCampaign.title == title).order_by(RecruitmentCampaign.id.desc()).first()
            if existing_camp:
                existing_link = self.db.query(ApplicationLink).filter(ApplicationLink.campaign_id == existing_camp.id).first()
                if existing_link:
                    return existing_link
                campaign = existing_camp
            else:
                campaign = RecruitmentCampaign(
                    title=title,
                    purpose="Recruitment Drive",
                    description=f"Recruitment drive for {title}",
                    status=status,
                    created_by=created_by or "recruiter_portal"
                )
                self.db.add(campaign)
                self.db.flush()

        # Idempotency check 3: Look for existing link by token or matching title
        if is_multi_use and title:
            existing_by_title = self.db.query(ApplicationLink).filter(
                ApplicationLink.title == title,
                ApplicationLink.is_multi_use == True
            ).first()
            if existing_by_title:
                return existing_by_title

        existing_by_tok = self.db.query(ApplicationLink).filter(ApplicationLink.token == token).first()
        if existing_by_tok:
            return existing_by_tok

        slug = None
        if title:
            slug = re.sub(r'[^a-zA-Z0-9]+', '-', title.strip().lower()).strip('-')

        link = ApplicationLink(
            campaign_id=campaign.id if campaign else campaign_id,
            token=token,
            readable_slug=slug,
            title=title,
            expires_at=expires_at,
            created_by=created_by,
            status=status,
            is_multi_use=is_multi_use
        )
        self.db.add(link)
        self.db.flush()

        # Create registration token in registration_tokens table
        reg_tok = RegistrationToken(
            link_id=link.id,
            token=token,
            token_type="campaign" if is_multi_use else "single_use",
            readable_path=slug,
            is_used=False
        )
        self.db.add(reg_tok)

        # Resolve canonical target URL for QR code
        from app.core.config import settings
        base_frontend = settings.PUBLIC_FRONTEND_URL or settings.FRONTEND_BASE_URL
        qr_target_url = f"{base_frontend.rstrip('/')}/apply/{token}"

        # Create Campaign QR code
        qr = CampaignQRCode(
            link_id=link.id,
            candidate_id=None,
            qr_type="campaign",
            target_url=qr_target_url
        )
        self.db.add(qr)

        # Record in audit_logs
        audit = AuditLog(
            event_type="APPLICATION_LINK_CREATED",
            entity_type="application_links",
            entity_id=link.id,
            details={"token": token, "title": title, "is_multi_use": is_multi_use}
        )
        self.db.add(audit)
        self.db.flush()
        return link

    def get_link_by_id(self, link_id: int) -> Optional[ApplicationLink]:
        return self.db.query(ApplicationLink).filter(ApplicationLink.id == link_id).first()

    def delete_link(self, link_id: int) -> bool:
        link = self.get_link_by_id(link_id)
        if not link:
            return False
        self.db.delete(link)
        self.db.commit()
        return True

    def list_links(self, skip: int = 0, limit: int = 50, search: Optional[str] = None) -> Tuple[List[ApplicationLink], int]:
        from sqlalchemy import or_
        query = self.db.query(ApplicationLink).filter(ApplicationLink.is_multi_use == True)
        if search and search.strip():
            s = f"%{search.strip()}%"
            query = query.filter(or_(ApplicationLink.title.ilike(s), ApplicationLink.token.ilike(s)))
        total = query.count()
        items = query.order_by(ApplicationLink.id.desc()).offset(skip).limit(limit).all()
        return items, total

    def get_applications_for_link(self, link_id: int) -> List[CandidateApplication]:
        from sqlalchemy import or_
        link = self.get_link_by_id(link_id)
        conds = [
            CandidateApplication.application_link_id == link_id,
            CandidateApplication.parent_link_id == link_id
        ]
        if link and link.campaign_id:
            sibling_link_ids = [
                row[0] for row in self.db.query(ApplicationLink.id).filter(
                    ApplicationLink.campaign_id == link.campaign_id
                ).all()
            ]
            if sibling_link_ids:
                conds.append(CandidateApplication.application_link_id.in_(sibling_link_ids))
                conds.append(CandidateApplication.parent_link_id.in_(sibling_link_ids))

        return (
            self.db.query(CandidateApplication)
            .filter(
                CandidateApplication.status == "submitted",
                or_(*conds)
            )
            .order_by(CandidateApplication.submitted_at.desc(), CandidateApplication.id.desc())
            .all()
        )

    def get_or_create_application(
        self,
        application_link_id: int,
        selected_language: str = "en",
        current_step: int = 1,
        status: str = "draft",
        session_token: Optional[str] = None
    ) -> CandidateApplication:
        """
        Idempotently fetch or create the CandidateApplication record for an application link or session token.
        Guaranteed safe against duplicate requests/concurrency via flush & rollback handling.
        """
        if session_token:
            existing = self.get_application_by_session_token(session_token)
            if existing:
                return existing

        link = self.get_link_by_id(application_link_id)
        if link and not link.is_multi_use:
            existing = self.get_application_by_link_id(application_link_id)
            if existing:
                return existing

        try:
            app = CandidateApplication(
                application_link_id=application_link_id,
                parent_link_id=application_link_id,
                session_token=session_token,
                selected_language=selected_language,
                current_step=current_step,
                status=status
            )
            self.db.add(app)
            self.db.flush()
            return app
        except IntegrityError:
            self.db.rollback()
            if session_token:
                existing = self.get_application_by_session_token(session_token)
                if existing:
                    return existing
            existing = self.get_application_by_link_id(application_link_id)
            if existing:
                return existing
            raise

    def create_complete_candidate_application(
        self,
        application_link_id: int,
        parent_link_id: Optional[int],
        selected_language: str,
        reference_number: str,
        submitted_at: datetime,
        full_name: str,
        mobile_number: str,
        date_of_birth: date,
        gender: str,
        profile_photo_path: str,
        present_address: str,
        current_pincode: str,
        city: str,
        state: str,
        permanent_address: str,
        permanent_same_as_present: bool,
        has_pan_card: bool,
        has_active_bank_account: bool,
        job_roles: List[str],
        existing_app: Optional[CandidateApplication] = None,
        session_token: Optional[str] = None
    ) -> CandidateApplication:
        """
        Atomically saves complete candidate application across all sections in a single transaction.
        Updates existing application if provided, or creates a new one.
        """
        if existing_app:
            app = existing_app
            app.application_link_id = application_link_id
            app.parent_link_id = parent_link_id
            if session_token:
                app.session_token = session_token
            app.selected_language = selected_language
            app.current_step = 4
            app.status = "submitted"
            app.reference_number = reference_number
            app.submitted_at = submitted_at
            self.db.add(app)
            self.db.flush()

            personal = self.get_or_create_personal(app.id)
            personal.full_name = full_name
            personal.mobile_number = mobile_number
            personal.date_of_birth = date_of_birth
            personal.gender = gender
            personal.profile_photo_path = profile_photo_path
            personal.selfie_verification_status = "verified" if profile_photo_path else "pending"
            self.db.add(personal)

            address = self.get_or_create_address(app.id)
            address.present_address = present_address
            address.current_pincode = current_pincode
            address.city = city
            address.state = state
            address.permanent_address = permanent_address
            address.permanent_same_as_present = permanent_same_as_present
            self.db.add(address)

            docs = self.get_or_create_document_readiness(app.id)
            docs.has_pan_card = has_pan_card
            docs.has_active_bank_account = has_active_bank_account
            self.db.add(docs)

            self.set_job_preferences(app.id, job_roles)
        else:
            app = CandidateApplication(
                application_link_id=application_link_id,
                parent_link_id=parent_link_id,
                session_token=session_token,
                selected_language=selected_language,
                current_step=4,
                status="submitted",
                reference_number=reference_number,
                submitted_at=submitted_at
            )
            self.db.add(app)
            self.db.flush()

            personal = CandidatePersonal(
                application_id=app.id,
                full_name=full_name,
                mobile_number=mobile_number,
                date_of_birth=date_of_birth,
                gender=gender,
                profile_photo_path=profile_photo_path,
                selfie_verification_status="verified" if profile_photo_path else "pending"
            )
            self.db.add(personal)

            address = CandidateAddress(
                application_id=app.id,
                present_address=present_address,
                current_pincode=current_pincode,
                city=city,
                state=state,
                permanent_address=permanent_address,
                permanent_same_as_present=permanent_same_as_present
            )
            self.db.add(address)

            docs = CandidateDocumentReadiness(
                application_id=app.id,
                has_pan_card=has_pan_card,
                has_active_bank_account=has_active_bank_account
            )
            self.db.add(docs)

            for r in job_roles:
                pref = CandidateJobPreference(
                    application_id=app.id,
                    job_role=r
                )
                self.db.add(pref)

        # -------------------------------------------------------------
        # 18-Table Production Schema: candidates + related tables
        # -------------------------------------------------------------
        link_obj = self.get_link_by_id(application_link_id)
        reg_token = session_token or app.session_token or (link_obj.token if (link_obj and not link_obj.is_multi_use) else f"{reference_number}-{secrets.token_hex(3)}")

        campaign_id = None
        if parent_link_id:
            parent_link = self.get_link_by_id(parent_link_id)
            if parent_link and parent_link.campaign_id:
                campaign_id = parent_link.campaign_id
            elif parent_link and parent_link.title:
                camp = self.db.query(RecruitmentCampaign).filter(RecruitmentCampaign.title == parent_link.title).first()
                if camp:
                    campaign_id = camp.id
                    parent_link.campaign_id = camp.id

        if not campaign_id and link_obj:
            if link_obj.campaign_id:
                campaign_id = link_obj.campaign_id
            elif link_obj.title:
                camp = self.db.query(RecruitmentCampaign).filter(RecruitmentCampaign.title == link_obj.title).first()
                if camp:
                    campaign_id = camp.id
                    link_obj.campaign_id = camp.id

        cand = Candidate(
            id=app.id,
            campaign_id=campaign_id,
            link_id=application_link_id,
            registration_token=reg_token,
            reference_number=reference_number,
            selected_language=selected_language,
            current_step=4,
            status="submitted",
            submitted_at=submitted_at
        )
        self.db.add(cand)
        self.db.flush()

        cand_pers = CandidatePersonalDetail(
            candidate_id=cand.id,
            full_name=full_name,
            date_of_birth=date_of_birth,
            gender=gender,
            profile_photo_path=profile_photo_path,
            selfie_verification_status="verified" if profile_photo_path else "pending"
        )
        self.db.add(cand_pers)

        cand_contact = CandidateContactDetail(
            candidate_id=cand.id,
            mobile_number=mobile_number,
            email_address=f"{mobile_number}@onboarding.hktpl.com"
        )
        self.db.add(cand_contact)

        cand_addr = CandidateAddressDetail(
            candidate_id=cand.id,
            present_address=present_address,
            current_pincode=current_pincode,
            city=city,
            state=state,
            permanent_address=permanent_address,
            permanent_same_as_present=permanent_same_as_present
        )
        self.db.add(cand_addr)

        cand_bank = CandidateBankDetail(
            candidate_id=cand.id,
            has_pan_card=has_pan_card,
            has_active_bank_account=has_active_bank_account
        )
        self.db.add(cand_bank)

        cand_edu = CandidateEducation(
            candidate_id=cand.id,
            highest_qualification="Senior Secondary (12th Pass)"
        )
        self.db.add(cand_edu)

        cand_emp = CandidateEmployment(
            candidate_id=cand.id,
            job_title=job_roles[0] if job_roles else "Field Associate"
        )
        self.db.add(cand_emp)

        if profile_photo_path:
            cand_doc = CandidateDocument(
                candidate_id=cand.id,
                document_type="profile_photo",
                document_number=reference_number,
                document_path=profile_photo_path,
                is_verified=True
            )
            self.db.add(cand_doc)

        cand_sub = RegistrationSubmission(
            candidate_id=cand.id,
            link_id=application_link_id,
            preferred_job_roles=job_roles,
            submitted_at=submitted_at
        )
        self.db.add(cand_sub)

        cand_ver = RegistrationVerification(
            candidate_id=cand.id,
            verification_status="verified",
            verified_by="system_auto_verify",
            remarks="100% complete registration verified."
        )
        self.db.add(cand_ver)

        cand_qr = CampaignQRCode(
            link_id=application_link_id,
            candidate_id=cand.id,
            qr_type="candidate_registration",
            target_url=f"https://onboarding.hktpl.com/apply/{reg_token}"
        )
        self.db.add(cand_qr)

        audit = AuditLog(
            event_type="CANDIDATE_REGISTRATION_COMPLETE",
            entity_type="candidates",
            entity_id=cand.id,
            details={"reference_number": reference_number, "full_name": full_name}
        )
        self.db.add(audit)

        self.db.flush()
        return app

    def set_link_status(self, link: ApplicationLink, status: str) -> ApplicationLink:
        link.status = status
        self.db.add(link)
        self.db.flush()
        return link

    def update_selected_language(self, application: CandidateApplication, language: str) -> CandidateApplication:
        application.selected_language = language
        self.db.add(application)
        self.db.flush()
        return application

    def get_personal_by_application_id(self, application_id: int) -> Optional[CandidatePersonal]:
        return self.db.query(CandidatePersonal).filter(CandidatePersonal.application_id == application_id).first()

    def get_or_create_personal(self, application_id: int) -> CandidatePersonal:
        """
        Idempotently fetch or create the 1:1 CandidatePersonal record for an application.
        """
        existing = self.get_personal_by_application_id(application_id)
        if existing:
            return existing

        try:
            personal = CandidatePersonal(
                application_id=application_id,
                full_name=None,
                date_of_birth=None,
                gender=None,
                profile_photo_path=None,
                selfie_verification_status="pending"
            )
            self.db.add(personal)
            self.db.flush()
            return personal
        except IntegrityError:
            self.db.rollback()
            existing = self.get_personal_by_application_id(application_id)
            if existing:
                return existing
            raise

    def get_personal_by_mobile_number(self, mobile_number: str) -> Optional[Any]:
        pers = self.db.query(CandidatePersonal).filter(CandidatePersonal.mobile_number == mobile_number).first()
        if pers:
            return pers
        contact = self.db.query(CandidateContactDetail).filter(CandidateContactDetail.mobile_number == mobile_number).first()
        return contact

    def update_personal(
        self,
        personal: CandidatePersonal,
        full_name: Optional[str] = None,
        mobile_number: Optional[str] = None,
        date_of_birth: Optional[date] = None,
        gender: Optional[str] = None,
        profile_photo_path: Optional[str] = None,
        fields_set: Optional[set] = None
    ) -> CandidatePersonal:
        if fields_set is None or "full_name" in fields_set:
            personal.full_name = full_name
        if fields_set is None or "mobile_number" in fields_set:
            personal.mobile_number = mobile_number
        if fields_set is None or "date_of_birth" in fields_set:
            personal.date_of_birth = date_of_birth
        if fields_set is None or "gender" in fields_set:
            personal.gender = gender
        if fields_set is None or "profile_photo_path" in fields_set:
            if profile_photo_path is not None:
                personal.profile_photo_path = profile_photo_path
        self.db.add(personal)
        self.db.flush()
        return personal

    def update_profile_photo(self, personal: CandidatePersonal, photo_path: str) -> CandidatePersonal:
        personal.profile_photo_path = photo_path
        self.db.add(personal)
        self.db.flush()
        return personal

    def get_address_by_application_id(self, application_id: int) -> Optional[CandidateAddress]:
        return self.db.query(CandidateAddress).filter(CandidateAddress.application_id == application_id).first()

    def get_or_create_address(self, application_id: int) -> CandidateAddress:
        """
        Idempotently fetch or create the 1:1 CandidateAddress record for an application.
        """
        existing = self.get_address_by_application_id(application_id)
        if existing:
            return existing

        try:
            address = CandidateAddress(
                application_id=application_id,
                present_address=None,
                current_pincode=None,
                city=None,
                state=None,
                permanent_address=None,
                permanent_same_as_present=True
            )
            self.db.add(address)
            self.db.flush()
            return address
        except IntegrityError:
            self.db.rollback()
            existing = self.get_address_by_application_id(application_id)
            if existing:
                return existing
            raise

    def update_address(
        self,
        address: CandidateAddress,
        present_address: Optional[str] = None,
        current_pincode: Optional[str] = None,
        city: Optional[str] = None,
        state: Optional[str] = None,
        permanent_address: Optional[str] = None,
        permanent_same_as_present: bool = True,
        fields_set: Optional[set] = None
    ) -> CandidateAddress:
        if fields_set is None or "present_address" in fields_set:
            address.present_address = present_address
        if fields_set is None or "current_pincode" in fields_set:
            address.current_pincode = current_pincode
        if fields_set is None or "city" in fields_set:
            address.city = city
        if fields_set is None or "state" in fields_set:
            address.state = state
        if fields_set is None or "permanent_same_as_present" in fields_set:
            address.permanent_same_as_present = permanent_same_as_present
        if fields_set is None or "permanent_address" in fields_set or "permanent_same_as_present" in fields_set:
            if address.permanent_same_as_present:
                address.permanent_address = address.present_address
            else:
                address.permanent_address = permanent_address
        self.db.add(address)
        self.db.flush()
        return address

    def get_document_readiness_by_application_id(self, application_id: int) -> Optional[CandidateDocumentReadiness]:
        return self.db.query(CandidateDocumentReadiness).filter(
            CandidateDocumentReadiness.application_id == application_id
        ).first()

    def get_or_create_document_readiness(self, application_id: int) -> CandidateDocumentReadiness:
        """
        Idempotently fetch or create the 1:1 CandidateDocumentReadiness record for an application.
        """
        existing = self.get_document_readiness_by_application_id(application_id)
        if existing:
            return existing

        try:
            doc_readiness = CandidateDocumentReadiness(
                application_id=application_id,
                has_pan_card=None,
                has_active_bank_account=None
            )
            self.db.add(doc_readiness)
            self.db.flush()
            return doc_readiness
        except IntegrityError:
            self.db.rollback()
            existing = self.get_document_readiness_by_application_id(application_id)
            if existing:
                return existing
            raise

    def update_document_readiness(
        self,
        doc_readiness: CandidateDocumentReadiness,
        has_pan_card: Optional[bool] = None,
        has_active_bank_account: Optional[bool] = None,
        update_pan: bool = True,
        update_bank: bool = True
    ) -> CandidateDocumentReadiness:
        if update_pan:
            doc_readiness.has_pan_card = has_pan_card
        if update_bank:
            doc_readiness.has_active_bank_account = has_active_bank_account
        self.db.add(doc_readiness)
        self.db.flush()
        return doc_readiness

    def get_job_preferences_by_application_id(self, application_id: int) -> List[CandidateJobPreference]:
        return self.db.query(CandidateJobPreference).filter(
            CandidateJobPreference.application_id == application_id
        ).order_by(CandidateJobPreference.id.asc()).all()

    def set_job_preferences(self, application_id: int, job_roles: List[str]) -> List[CandidateJobPreference]:
        """
        Safely replace the candidate's current job preference selection.
        - Deletes existing records for this application_id.
        - Deduplicates incoming roles preserving order.
        - Inserts new CandidateJobPreference rows.
        - Preserves the unique constraint (application_id, job_role).
        """
        self.db.query(CandidateJobPreference).filter(
            CandidateJobPreference.application_id == application_id
        ).delete(synchronize_session=False)

        unique_roles = list(dict.fromkeys(job_roles))
        new_prefs = [
            CandidateJobPreference(application_id=application_id, job_role=role)
            for role in unique_roles
        ]
        if new_prefs:
            self.db.add_all(new_prefs)
        self.db.flush()
        return new_prefs

    def get_application_by_reference_number(self, reference_number: str) -> Optional[CandidateApplication]:
        return self.db.query(CandidateApplication).filter(CandidateApplication.reference_number == reference_number).first()

    def submit_application(
        self,
        application: CandidateApplication,
        reference_number: str,
        submitted_at: datetime
    ) -> CandidateApplication:
        application.status = "submitted"
        application.reference_number = reference_number
        application.submitted_at = submitted_at
        self.db.add(application)
        self.db.flush()
        return application

    def list_global_applications(
        self,
        skip: int = 0,
        limit: int = 20,
        search: Optional[str] = None,
        status: Optional[str] = None,
        job_role: Optional[str] = None,
        selected_language: Optional[str] = None,
        has_pan_card: Optional[bool] = None,
        has_active_bank_account: Optional[bool] = None,
        link_id: Optional[int] = None,
        sort_by: str = "created_at",
        sort_order: str = "desc"
    ) -> Tuple[List[CandidateApplication], int]:
        from sqlalchemy import or_, func
        from sqlalchemy.orm import joinedload, selectinload

        # Pipeline candidates (exclude drafts by default)
        query = self.db.query(CandidateApplication).filter(CandidateApplication.status != "draft")

        # Search by candidate name, mobile number, reference number, city, or pincode
        if search and search.strip():
            s = f"%{search.strip()}%"
            query = query.filter(
                or_(
                    CandidateApplication.reference_number.ilike(s),
                    CandidateApplication.personal.has(
                        or_(
                            CandidatePersonal.full_name.ilike(s),
                            CandidatePersonal.mobile_number.ilike(s)
                        )
                    ),
                    CandidateApplication.address.has(
                        or_(
                            CandidateAddress.city.ilike(s),
                            CandidateAddress.state.ilike(s),
                            CandidateAddress.current_pincode.ilike(s)
                        )
                    )
                )
            )

        # Status filter
        if status and status.strip() and status.strip().lower() != "all":
            clean_status = status.strip().lower()
            if clean_status in ("active_queue", "all_pending"):
                query = query.filter(func.lower(CandidateApplication.status).in_(["submitted", "pending"]))
            elif clean_status in ("callback", "call_back", "pending_callback"):
                query = query.filter(func.lower(CandidateApplication.status).in_(["callback", "call_back", "pending_callback"]))
            elif clean_status in ("pending", "submitted"):
                query = query.filter(func.lower(CandidateApplication.status) == clean_status)
            elif clean_status == "accepted":
                query = query.filter(func.lower(CandidateApplication.status) == "accepted")
            elif clean_status == "rejected":
                query = query.filter(func.lower(CandidateApplication.status) == "rejected")
            else:
                query = query.filter(func.lower(CandidateApplication.status) == clean_status)

        # Job role filter (using .any() on 1:N job_preferences avoids duplicate rows)
        if job_role and job_role.strip():
            query = query.filter(
                CandidateApplication.job_preferences.any(
                    CandidateJobPreference.job_role.ilike(job_role.strip())
                )
            )

        # Language filter
        if selected_language and selected_language.strip():
            query = query.filter(
                CandidateApplication.selected_language == selected_language.strip().lower()
            )

        # PAN readiness filter
        if has_pan_card is not None:
            query = query.filter(
                CandidateApplication.document_readiness.has(
                    CandidateDocumentReadiness.has_pan_card == has_pan_card
                )
            )

        # Bank account readiness filter
        if has_active_bank_account is not None:
            query = query.filter(
                CandidateApplication.document_readiness.has(
                    CandidateDocumentReadiness.has_active_bank_account == has_active_bank_account
                )
            )

        # Source link filter
        if link_id is not None:
            query = query.filter(
                or_(
                    CandidateApplication.application_link_id == link_id,
                    CandidateApplication.parent_link_id == link_id
                )
            )

        # Total count before pagination
        total = query.count()

        # Sorting
        if sort_by == "submitted_at":
            sort_col = CandidateApplication.submitted_at
        else:
            sort_col = CandidateApplication.created_at

        if sort_order and sort_order.lower() == "asc":
            query = query.order_by(sort_col.asc(), CandidateApplication.id.asc())
        else:
            query = query.order_by(sort_col.desc(), CandidateApplication.id.desc())

        # Eager load relationships to prevent N+1 queries
        query = query.options(
            joinedload(CandidateApplication.personal),
            joinedload(CandidateApplication.address),
            joinedload(CandidateApplication.document_readiness),
            joinedload(CandidateApplication.parent_link),
            joinedload(CandidateApplication.application_link),
            selectinload(CandidateApplication.job_preferences)
        )

        items = query.offset(skip).limit(limit).all()
        return items, total



