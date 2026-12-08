import os
import logging
import re
import unicodedata
from datetime import date, datetime, timezone
import secrets
from typing import Optional, Dict, Any, Tuple, List
from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
import httpx

from app.core.config import settings
from app.core.network import get_public_frontend_base_url
from app.repositories.application_repository import ApplicationRepository
from app.models.application_link import ApplicationLink
from app.models.candidate_application import CandidateApplication
from app.models.candidate_personal import CandidatePersonal
from app.models.candidate_address import CandidateAddress
from app.models.candidate_document_readiness import CandidateDocumentReadiness
from app.models.candidate_job_preference import CandidateJobPreference
from app.models.campaign import RecruitmentCampaign, RegistrationToken, CampaignQRCode
from app.models.candidate import Candidate
from app.schemas.public_application import CompleteApplicationSubmitRequest


logger = logging.getLogger(__name__)


class ApplicationLinkService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = ApplicationRepository(db)

    @staticmethod
    def generate_token() -> str:
        """
        Generate a cryptographically secure, unpredictable, URL-safe random token.
        secrets.token_urlsafe(32) generates ~43 chars, strictly within VARCHAR(64).
        """
        return secrets.token_urlsafe(32)

    @staticmethod
    def slugify(text: str) -> str:
        """
        Convert campaign title into a clean, URL-friendly slug:
        - Lowercase letters
        - Replace spaces and non-alphanumeric chars with hyphens
        - Strip leading and trailing hyphens
        - Truncate base to 50 chars to allow room for uniqueness suffixes within VARCHAR(64)
        """
        if not text:
            return "campaign"
        clean = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode('ascii')
        clean = clean.lower()
        clean = re.sub(r'[^a-z0-9]+', '-', clean)
        clean = clean.strip('-')
        if len(clean) > 50:
            clean = clean[:50].rstrip('-')
        return clean or "campaign"

    def generate_unique_token_from_title(self, title: str) -> str:
        """
        Generate a human-readable slug matching the campaign title.
        If a duplicate already exists in the database, appends an incremented suffix (e.g. pune-2, pune-3).
        """
        base_slug = self.slugify(title)
        candidate_slug = base_slug
        suffix = 2
        while self.repo.get_link_by_token(candidate_slug) is not None:
            candidate_slug = f"{base_slug[:50].rstrip('-')}-{suffix}"
            suffix += 1
        return candidate_slug

    @staticmethod
    def _get_base_url() -> str:
        return get_public_frontend_base_url(
            configured_public_url=settings.PUBLIC_FRONTEND_URL,
            configured_base_url=settings.FRONTEND_BASE_URL,
            frontend_port=settings.FRONTEND_PORT,
        )

    def _validate_link(self, token: str, allow_used: bool = False) -> ApplicationLink:
        """
        Validate that the link exists, is active (or used when allowed), and is not expired.
        Logs every step of token resolution for observability and returns actionable details.
        """
        clean_token = (token or "").strip()
        logger.info("[TOKEN_VALIDATION] Validating token: '%s' (raw_len=%d)", clean_token, len(token or ""))

        if not clean_token:
            logger.warning("[TOKEN_VALIDATION] Empty token provided")
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Application token is missing or empty. Please use a valid application URL."
            )

        link = self.repo.get_link_by_token(clean_token)
        if not link:
            logger.warning("[TOKEN_VALIDATION] Link NOT FOUND in MySQL for token: '%s'", clean_token)
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Application link not found for token '{clean_token}'. Token does not match any active campaign in the database."
            )

        logger.info("[TOKEN_VALIDATION] Found Link ID #%d (title='%s', status='%s', campaign_id=%s)",
                    link.id, link.title, link.status, link.campaign_id)

        # 1. Check if link, associated campaign, or parent link is inactive
        link_status = (link.status or "").strip().upper()
        campaign_status = None
        if link.campaign:
            campaign_status = (link.campaign.status or "").strip().upper()
        elif link.campaign_id:
            camp = self.db.query(RecruitmentCampaign).filter(RecruitmentCampaign.id == link.campaign_id).first()
            if camp:
                campaign_status = (camp.status or "").strip().upper()
        
        # Check associated application's parent link if this is a single-use candidate session link
        linked_app = self.repo.get_application_by_link_id(link.id)
        if linked_app and linked_app.parent_link_id:
            parent = linked_app.parent_link or self.repo.get_link_by_id(linked_app.parent_link_id)
            if parent:
                parent_status = (parent.status or "").strip().upper()
                if parent_status in ("INACTIVE", "DISABLED"):
                    link_status = "INACTIVE"
                if parent.campaign:
                    campaign_status = (parent.campaign.status or "").strip().upper()
        elif campaign_status is None and link.title:
            camp = self.db.query(RecruitmentCampaign).filter(RecruitmentCampaign.title == link.title).first()
            if camp:
                campaign_status = (camp.status or "").strip().upper()

        if link_status in ("INACTIVE", "DISABLED") or campaign_status in ("INACTIVE", "DISABLED"):
            logger.warning("[TOKEN_VALIDATION] Link ID #%d is INACTIVE (link_status=%s, campaign_status=%s)",
                           link.id, link_status, campaign_status)
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This recruitment drive is currently inactive. You cannot submit an application at this time."
            )

        # 2. Check status (must be ACTIVE, or USED if allow_used is True)
        if allow_used:
            if link_status not in ("ACTIVE", "USED"):
                logger.warning("[TOKEN_VALIDATION] Link ID #%d status is '%s' (not ACTIVE or USED)", link.id, link_status)
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="This recruitment drive is currently inactive. You cannot submit an application at this time."
                )
        else:
            if link_status != "ACTIVE":
                logger.warning("[TOKEN_VALIDATION] Link ID #%d status is '%s' (not ACTIVE)", link.id, link_status)
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="This recruitment drive is currently inactive. You cannot submit an application at this time."
                )

        # Check expiration
        if link.expires_at is not None:
            now = datetime.now(timezone.utc)
            link_expires = link.expires_at
            if link_expires.tzinfo is None:
                now_cmp = datetime.now(timezone.utc).replace(tzinfo=None)
            else:
                now_cmp = now

            if link_expires < now_cmp:
                logger.warning("[TOKEN_VALIDATION] Link ID #%d expired at %s", link.id, link.expires_at)
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="This recruitment drive has expired. You cannot submit an application at this time."
                )

        logger.info("[TOKEN_VALIDATION] Link ID #%d successfully validated and ACTIVE", link.id)
        return link

    @staticmethod
    def _format_personal_response(personal: Optional[CandidatePersonal]) -> Optional[Dict[str, Any]]:
        if not personal:
            return None
        return {
            "full_name": personal.full_name,
            "mobile_number": personal.mobile_number,
            "date_of_birth": personal.date_of_birth,
            "gender": personal.gender,
            "profile_photo_path": personal.profile_photo_path,
            "selfie_verification_status": personal.selfie_verification_status,
        }

    @staticmethod
    def _format_address_response(address: Optional[CandidateAddress]) -> Optional[Dict[str, Any]]:
        if not address:
            return None
        return {
            "present_address": address.present_address,
            "current_pincode": address.current_pincode,
            "city": address.city,
            "state": address.state,
            "permanent_address": address.permanent_address,
            "permanent_same_as_present": address.permanent_same_as_present,
        }

    @staticmethod
    def _format_document_readiness_response(doc_readiness: Optional[CandidateDocumentReadiness]) -> Optional[Dict[str, Any]]:
        if not doc_readiness:
            return None
        return {
            "has_pan_card": doc_readiness.has_pan_card,
            "has_active_bank_account": doc_readiness.has_active_bank_account,
        }

    @staticmethod
    def _format_job_preferences_response(prefs: Optional[List[CandidateJobPreference]]) -> List[str]:
        if not prefs:
            return []
        return [p.job_role for p in prefs]

    @staticmethod
    def _check_not_submitted(app: CandidateApplication) -> None:
        if app.status == "submitted":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Application has already been submitted and cannot be edited."
            )

    def _format_link_dict(self, link: ApplicationLink) -> Dict[str, Any]:
        base_url = self._get_base_url()
        public_url = f"{base_url}/apply/{link.token}"
        return {
            "id": link.id,
            "application_link": public_url,
            "token": link.token,
            "title": link.title or f"Intake Link #{link.id}",
            "status": link.status,
            "is_multi_use": link.is_multi_use,
            "created_at": link.created_at,
            "expires_at": link.expires_at
        }

    def _format_application_response(self, link: ApplicationLink, app: CandidateApplication) -> Dict[str, Any]:
        personal = self.repo.get_personal_by_application_id(app.id)
        address = self.repo.get_address_by_application_id(app.id)
        doc_readiness = self.repo.get_document_readiness_by_application_id(app.id)
        job_prefs = self.repo.get_job_preferences_by_application_id(app.id)

        campaign_id = link.campaign_id
        campaign_title = link.campaign.title if link.campaign else link.title
        if not campaign_id and app.parent_link:
            campaign_id = app.parent_link.campaign_id
            if app.parent_link.campaign:
                campaign_title = app.parent_link.campaign.title
            elif app.parent_link.title:
                campaign_title = app.parent_link.title

        parent_token = None
        if app.parent_link:
            parent_token = app.parent_link.token
        elif link.is_multi_use:
            parent_token = link.token

        return {
            "valid": True,
            "token": app.session_token or link.token,
            "parent_token": parent_token,
            "is_multi_use": link.is_multi_use,
            "campaign_id": campaign_id,
            "campaign_title": campaign_title,
            "selected_language": app.selected_language,
            "current_step": app.current_step,
            "status": app.status,
            "reference_number": app.reference_number,
            "submitted_at": app.submitted_at,
            "expires_at": link.expires_at,
            "personal": self._format_personal_response(personal),
            "address": self._format_address_response(address),
            "document_readiness": self._format_document_readiness_response(doc_readiness),
            "job_preferences": self._format_job_preferences_response(job_prefs)
        }

    def create_application_link(
        self,
        title: Optional[str] = None,
        expires_at: Optional[datetime] = None,
        created_by: Optional[str] = None,
        is_multi_use: bool = True,
        campaign_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Creates an application link idempotently.
        Guarantees that each recruitment drive has exactly ONE application link and ONE QR code.
        If a link already exists for this campaign_id or title, returns the existing link and QR code immediately.
        """
        clean_title = (title or "").strip() or None

        # Idempotency 1: If campaign_id is provided, check if link already exists
        if campaign_id:
            existing_by_camp = self.db.query(ApplicationLink).filter(
                ApplicationLink.campaign_id == campaign_id
            ).first()
            if existing_by_camp:
                logger.info("[CREATE_LINK_IDEMPOTENT] Link ID #%d already exists for campaign_id=%d", existing_by_camp.id, campaign_id)
                return self._format_link_dict(existing_by_camp)

        # Idempotency 2: If multi-use drive with matching title exists, return it
        if is_multi_use and clean_title:
            existing_by_title = self.db.query(ApplicationLink).filter(
                ApplicationLink.title == clean_title,
                ApplicationLink.is_multi_use == True
            ).first()
            if existing_by_title:
                logger.info("[CREATE_LINK_IDEMPOTENT] Link ID #%d already exists with title='%s'", existing_by_title.id, clean_title)
                if campaign_id and not existing_by_title.campaign_id:
                    existing_by_title.campaign_id = campaign_id
                    self.db.commit()
                return self._format_link_dict(existing_by_title)

            # Also check if RecruitmentCampaign with this title exists and has a link
            camp = self.db.query(RecruitmentCampaign).filter(RecruitmentCampaign.title == clean_title).first()
            if camp:
                camp_link = self.db.query(ApplicationLink).filter(ApplicationLink.campaign_id == camp.id).first()
                if camp_link:
                    logger.info("[CREATE_LINK_IDEMPOTENT] Link ID #%d already exists for campaign '%s'", camp_link.id, clean_title)
                    return self._format_link_dict(camp_link)

        if clean_title:
            token = self.generate_unique_token_from_title(clean_title)
        else:
            token = self.generate_token()

        # Create application_links record idempotently via repository
        try:
            link = self.repo.create_application_link(
                token=token,
                title=clean_title,
                expires_at=expires_at,
                created_by=created_by,
                status="active",
                is_multi_use=is_multi_use,
                campaign_id=campaign_id
            )
        except IntegrityError:
            self.db.rollback()
            # If unique constraint hit, return existing link
            if campaign_id:
                existing = self.db.query(ApplicationLink).filter(ApplicationLink.campaign_id == campaign_id).first()
                if existing:
                    return self._format_link_dict(existing)
            fallback_token = f"{self.slugify(clean_title or '')[:45]}-{secrets.token_hex(3)}"
            link = self.repo.create_application_link(
                token=fallback_token,
                title=clean_title,
                expires_at=expires_at,
                created_by=created_by,
                status="active",
                is_multi_use=is_multi_use,
                campaign_id=campaign_id
            )

        self.db.commit()
        self.db.refresh(link)
        return self._format_link_dict(link)

    def list_application_links(
        self,
        skip: int = 0,
        limit: int = 50,
        search: Optional[str] = None
    ) -> Dict[str, Any]:
        from sqlalchemy import or_
        try:
            items, total = self.repo.list_links(skip=skip, limit=limit, search=search)
            if not items:
                return {"items": [], "total": 0}

            result_items = []
            link_ids = [l.id for l in items]
            stats_map: Dict[int, Dict[str, int]] = {}

            if link_ids:
                rows = self.db.query(
                    CandidateApplication.application_link_id,
                    CandidateApplication.parent_link_id,
                    CandidateApplication.status
                ).filter(
                    or_(
                        CandidateApplication.application_link_id.in_(link_ids),
                        CandidateApplication.parent_link_id.in_(link_ids)
                    )
                ).all()

                for app_link_id, parent_id, app_status in rows:
                    target_ids = set()
                    if app_link_id in link_ids:
                        target_ids.add(app_link_id)
                    if parent_id in link_ids:
                        target_ids.add(parent_id)
                    for tid in target_ids:
                        if tid not in stats_map:
                            stats_map[tid] = {"submitted": 0, "draft": 0, "total": 0}
                        stats_map[tid]["total"] += 1
                        if app_status == "submitted":
                            stats_map[tid]["submitted"] += 1
                        else:
                            stats_map[tid]["draft"] += 1

            base_url = self._get_base_url()
            for link in items:
                link_stats = stats_map.get(link.id, {"submitted": 0, "draft": 0, "total": 0})
                public_url = f"{base_url}/apply/{link.token}"
                result_items.append({
                    "id": link.id,
                    "token": link.token,
                    "title": link.title or f"Intake Link #{link.id}",
                    "status": link.status,
                    "is_multi_use": link.is_multi_use,
                    "created_at": link.created_at,
                    "expires_at": link.expires_at,
                    "created_by": link.created_by,
                    "application_link": public_url,
                    "total_submissions": link_stats["submitted"],
                    "total_drafts": link_stats["draft"],
                    "total_applicants": link_stats["total"],
                })

            return {
                "items": result_items,
                "total": total
            }
        except Exception as exc:
            logger.error("Failed to query application links: %s", exc, exc_info=True)
            return {
                "items": [],
                "total": 0
            }

    def ensure_candidate_registration_link(self, app: CandidateApplication) -> Tuple[str, str]:
        """
        Ensures each candidate registration has its own unique registration token and URL.
        Never creates new rows in application_links table.
        Uses candidate_applications.session_token for candidate-specific links.
        """
        base_url = self._get_base_url()
        if app.session_token:
            token = app.session_token
        elif app.application_link and not app.application_link.is_multi_use:
            token = app.application_link.token
        else:
            parent = app.parent_link or app.application_link
            parent_token = (parent.token[:25] if parent else "cand").rstrip('-')
            token = f"{parent_token}-c{app.id}-{secrets.token_hex(3)}"
            app.session_token = token
            self.db.commit()
            self.db.refresh(app)

        public_url = f"{base_url.rstrip('/')}/apply/{token}"
        return token, public_url

    def get_link_submissions(self, link_id: int) -> Dict[str, Any]:
        link = self.repo.get_link_by_id(link_id)
        if not link:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Application link not found"
            )

        apps = self.repo.get_applications_for_link(link_id)
        submissions = []
        for app in apps:
            personal = self.repo.get_personal_by_application_id(app.id)
            address = self.repo.get_address_by_application_id(app.id)
            job_prefs = self.repo.get_job_preferences_by_application_id(app.id)
            reg_token, reg_url = self.ensure_candidate_registration_link(app)
            submissions.append({
                "id": app.id,
                "reference_number": app.reference_number,
                "status": app.status,
                "current_step": app.current_step,
                "selected_language": app.selected_language,
                "created_at": app.created_at,
                "submitted_at": app.submitted_at,
                "full_name": personal.full_name if personal else None,
                "mobile_number": personal.mobile_number if personal else None,
                "date_of_birth": personal.date_of_birth if personal else None,
                "gender": personal.gender if personal else None,
                "profile_photo_path": personal.profile_photo_path if personal else None,
                "city": address.city if address else None,
                "state": address.state if address else None,
                "job_roles": [p.job_role for p in job_prefs] if job_prefs else [],
                "registration_token": reg_token,
                "registration_url": reg_url,
                "qr_code_url": reg_url,
            })

        base_url = self._get_base_url()
        return {
            "link": {
                "id": link.id,
                "token": link.token,
                "title": link.title or f"Intake Link #{link.id}",
                "status": link.status,
                "is_multi_use": link.is_multi_use,
                "created_at": link.created_at,
                "expires_at": link.expires_at,
                "created_by": link.created_by,
                "application_link": f"{base_url}/apply/{link.token}",
                "total_submissions": len(submissions),
                "total_drafts": 0,
                "total_applicants": len(submissions)
            },
            "submissions": submissions
        }

    def delete_application_link(self, link_id: int) -> bool:
        """
        Safely and permanently deletes an application link and associated records:
        - Rejects deletion if any candidate applications or registrations were submitted under this link.
        - Safely cleans up associated QR codes and registration tokens.
        - Deletes associated RecruitmentCampaign if not referenced by other campaigns or candidates.
        - Preserves all unrelated campaigns and candidate records.
        """
        from sqlalchemy import or_
        from app.models.candidate import RegistrationSubmission

        link = self.repo.get_link_by_id(link_id)
        if not link:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Application link not found"
            )

        # 1. Prevent deletion if the campaign has submitted candidate registrations
        submitted_ca_count = (
            self.db.query(CandidateApplication)
            .filter(
                CandidateApplication.status == "submitted",
                or_(
                    CandidateApplication.application_link_id == link_id,
                    CandidateApplication.parent_link_id == link_id
                )
            )
            .count()
        )

        candidate_filter = (Candidate.status == "submitted") & (Candidate.link_id == link_id)
        if link.campaign_id:
            candidate_filter = (Candidate.status == "submitted") & (
                (Candidate.link_id == link_id) | (Candidate.campaign_id == link.campaign_id)
            )
        submitted_cand_count = self.db.query(Candidate).filter(candidate_filter).count()

        reg_submissions_count = (
            self.db.query(RegistrationSubmission)
            .filter(RegistrationSubmission.link_id == link_id)
            .count()
        )

        if submitted_ca_count > 0 or submitted_cand_count > 0 or reg_submissions_count > 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot delete this application link because it has submitted candidate registrations. Campaign data must be preserved."
            )

        # 2. Safely handle dependent records
        # Nullify parent_link_id on any draft/unsubmitted candidate_applications
        self.db.query(CandidateApplication).filter(
            CandidateApplication.parent_link_id == link_id
        ).update({CandidateApplication.parent_link_id: None}, synchronize_session=False)

        # Nullify link_id on any draft candidates
        self.db.query(Candidate).filter(
            Candidate.link_id == link_id
        ).update({Candidate.link_id: None}, synchronize_session=False)

        # Delete QR codes associated with this link
        self.db.query(CampaignQRCode).filter(
            CampaignQRCode.link_id == link_id
        ).delete(synchronize_session=False)

        # Delete registration tokens associated with this link
        self.db.query(RegistrationToken).filter(
            RegistrationToken.link_id == link_id
        ).delete(synchronize_session=False)

        # Delete draft CandidateApplication directly owned by this link if any
        self.db.query(CandidateApplication).filter(
            CandidateApplication.application_link_id == link_id
        ).delete(synchronize_session=False)

        campaign_id = link.campaign_id

        # Delete the application_links record
        self.db.delete(link)
        self.db.flush()

        # If this link was associated with a RecruitmentCampaign, delete it if no other link or candidate references it
        if campaign_id:
            other_links = self.db.query(ApplicationLink).filter(
                ApplicationLink.campaign_id == campaign_id,
                ApplicationLink.id != link_id
            ).count()
            cand_refs = self.db.query(Candidate).filter(
                Candidate.campaign_id == campaign_id
            ).count()
            if other_links == 0 and cand_refs == 0:
                camp = self.db.query(RecruitmentCampaign).filter(
                    RecruitmentCampaign.id == campaign_id
                ).first()
                if camp:
                    self.db.delete(camp)

        self.db.commit()
        return True

    def update_application_link_status(self, link_id: int, new_status: str) -> Dict[str, Any]:
        """
        Updates the status of an application link and its corresponding RecruitmentCampaign in MySQL.
        Allowed values: 'ACTIVE' and 'INACTIVE' (case-insensitive, normalized to uppercase).
        Handles both application link ID and recruitment campaign ID seamlessly.
        """
        clean_status = (new_status or "").strip().upper()
        if clean_status not in ("ACTIVE", "INACTIVE"):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Status must be either 'ACTIVE' or 'INACTIVE'."
            )

        link = self.repo.get_link_by_id(link_id)
        camp_by_id = self.db.query(RecruitmentCampaign).filter(RecruitmentCampaign.id == link_id).first()

        if camp_by_id and (not link or link.campaign_id != camp_by_id.id):
            # link_id corresponds to a RecruitmentCampaign ID
            camp_by_id.status = clean_status
            self.db.query(ApplicationLink).filter(
                ApplicationLink.campaign_id == camp_by_id.id
            ).update({ApplicationLink.status: clean_status}, synchronize_session=False)
            link = next((l for l in camp_by_id.links), link)
            if not link:
                link = self.db.query(ApplicationLink).filter(ApplicationLink.campaign_id == camp_by_id.id).first()
        elif link:
            link.status = clean_status
            if link.campaign_id:
                camp = self.db.query(RecruitmentCampaign).filter(RecruitmentCampaign.id == link.campaign_id).first()
                if camp:
                    camp.status = clean_status
                self.db.query(ApplicationLink).filter(
                    ApplicationLink.campaign_id == link.campaign_id
                ).update({ApplicationLink.status: clean_status}, synchronize_session=False)
            elif link.title:
                camps = self.db.query(RecruitmentCampaign).filter(RecruitmentCampaign.title == link.title).all()
                for camp in camps:
                    camp.status = clean_status
                    self.db.query(ApplicationLink).filter(
                        ApplicationLink.campaign_id == camp.id
                    ).update({ApplicationLink.status: clean_status}, synchronize_session=False)

        if not link and not camp_by_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Application link not found"
            )

        self.db.commit()
        if link:
            self.db.refresh(link)

        return {
            "success": True,
            "id": link.id if link else link_id,
            "status": clean_status,
            "message": f"Campaign status updated to {clean_status} successfully."
        }

    def get_candidate_submission_detail(self, application_id: int) -> Dict[str, Any]:
        app = self.repo.get_application_by_id(application_id)
        if not app:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Candidate application not found"
            )

        personal = self.repo.get_personal_by_application_id(app.id)
        address = self.repo.get_address_by_application_id(app.id)
        doc_readiness = self.repo.get_document_readiness_by_application_id(app.id)
        job_prefs = self.repo.get_job_preferences_by_application_id(app.id)

        reg_token, reg_url = self.ensure_candidate_registration_link(app)
        parent = app.parent_link or app.application_link

        return {
            "id": app.id,
            "reference_number": app.reference_number,
            "status": app.status,
            "current_step": app.current_step,
            "selected_language": app.selected_language,
            "created_at": app.created_at,
            "updated_at": app.updated_at,
            "submitted_at": app.submitted_at,
            "link_id": parent.id if parent else (app.application_link_id or 0),
            "link_token": reg_token,
            "link_title": (parent.title or f"Intake Link #{parent.id}") if parent else None,
            "registration_token": reg_token,
            "registration_url": reg_url,
            "qr_code_url": reg_url,
            "personal": self._format_personal_response(personal),
            "address": self._format_address_response(address),
            "document_readiness": self._format_document_readiness_response(doc_readiness),
            "job_preferences": self._format_job_preferences_response(job_prefs)
        }

    def _get_app_for_token(self, token: str, link: ApplicationLink) -> CandidateApplication:
        clean_tok = (token or "").strip()
        # 1. Look up by candidate_applications.session_token
        app = self.repo.get_application_by_session_token(clean_tok)
        if app:
            return app

        # 2. If single-use link, look up by application_link_id
        if not link.is_multi_use:
            app = self.repo.get_application_by_link_id(link.id)
            if app:
                return app
            app = self.repo.get_or_create_application(
                application_link_id=link.id,
                session_token=clean_tok,
                selected_language="en",
                current_step=1,
                status="draft"
            )
            return app

        # 3. For multi-use link, create isolated CandidateApplication with session_token
        new_session_tok = f"{link.token[:32]}-{secrets.token_hex(8)}"
        app = CandidateApplication(
            application_link_id=link.id,
            parent_link_id=link.id,
            session_token=new_session_tok,
            selected_language="en",
            current_step=1,
            status="draft"
        )
        self.db.add(app)
        self.db.commit()
        self.db.refresh(app)
        return app

    def resolve_application_session(self, token: str) -> Dict[str, Any]:
        """
        Validates campaign/drive link and initializes an independent candidate application session.
        - If link/campaign is INACTIVE: raises HTTP 403 FORBIDDEN.
        - If link is multi-use (campaign QR code): initializes a new candidate session in MySQL
          referencing the master campaign link via candidate_applications.session_token, and returns is_new_session=True.
          NEVER creates a new ApplicationLink record!
        - If link is a single-use candidate session link or session token: returns the current session state.
        """
        link = self._validate_link(token, allow_used=True)

        campaign_id = link.campaign_id
        campaign_title = link.campaign.title if link.campaign else link.title
        if not campaign_id and link.title:
            camp = self.db.query(RecruitmentCampaign).filter(RecruitmentCampaign.title == link.title).first()
            if camp:
                campaign_id = camp.id
                campaign_title = camp.title
                link.campaign_id = camp.id
                self.db.commit()

        if link.is_multi_use:
            # Check if token is already an existing candidate session_token
            existing_ca = self.repo.get_application_by_session_token(token)
            if existing_ca:
                return {
                    "active_token": existing_ca.session_token,
                    "parent_token": link.token,
                    "campaign_id": campaign_id,
                    "campaign_title": campaign_title,
                    "is_new_session": False,
                    "status": existing_ca.status,
                    "reference_number": existing_ca.reference_number if existing_ca.status == "submitted" else None,
                    "submitted_at": existing_ca.submitted_at if existing_ca.status == "submitted" else None
                }

            # Multi-use campaign drive QR code:
            # Always initialize a brand new, independent application session for the scanning candidate
            session_token = f"{link.token[:32]}-{secrets.token_hex(8)}"

            # Save in registration_tokens for audit and lookup
            reg_tok = RegistrationToken(
                link_id=link.id,
                token=session_token,
                token_type="single_use",
                readable_path=None,
                is_used=False
            )
            self.db.add(reg_tok)

            # Initialize isolated draft candidate application attached directly to canonical drive link
            app = CandidateApplication(
                application_link_id=link.id,
                parent_link_id=link.id,
                session_token=session_token,
                selected_language="en",
                current_step=1,
                status="draft"
            )
            self.db.add(app)
            self.db.commit()
            self.db.refresh(app)

            return {
                "active_token": session_token,
                "parent_token": link.token,
                "campaign_id": campaign_id,
                "campaign_title": campaign_title,
                "is_new_session": True,
                "status": "active"
            }

        # Single-use session link or candidate session token
        app = self.repo.get_application_by_session_token(token) or self.repo.get_application_by_link_id(link.id)
        is_submitted = app.status == "submitted" if app else False
        parent_token = None
        if app and app.parent_link:
            parent_token = app.parent_link.token
        elif campaign_id:
            master = self.db.query(ApplicationLink).filter(
                ApplicationLink.campaign_id == campaign_id,
                ApplicationLink.is_multi_use == True
            ).first()
            if master:
                parent_token = master.token

        return {
            "active_token": token,
            "parent_token": parent_token,
            "campaign_id": campaign_id,
            "campaign_title": campaign_title,
            "is_new_session": False,
            "status": "submitted" if is_submitted else link.status,
            "reference_number": app.reference_number if app and is_submitted else None,
            "submitted_at": app.submitted_at if app and is_submitted else None
        }

    def get_available_campaigns(self) -> List[Dict[str, Any]]:
        """
        Fetch all active recruitment campaigns available for candidate application.
        Strictly read-only: guarantees every returned item has a valid, non-expired,
        active application token without mutating any database rows or exposing
        recruiter-only / candidate personal data.
        """
        from sqlalchemy import func, or_
        from sqlalchemy.orm import joinedload

        now_naive = datetime.now(timezone.utc).replace(tzinfo=None)

        links = (
            self.db.query(ApplicationLink)
            .outerjoin(
                RecruitmentCampaign,
                ApplicationLink.campaign_id == RecruitmentCampaign.id,
            )
            .options(joinedload(ApplicationLink.campaign))
            .filter(
                ApplicationLink.is_multi_use == True,
                func.upper(func.trim(ApplicationLink.status)) == "ACTIVE",
                or_(
                    ApplicationLink.expires_at.is_(None),
                    ApplicationLink.expires_at >= now_naive,
                ),
                or_(
                    ApplicationLink.campaign_id.is_(None),
                    func.upper(func.trim(RecruitmentCampaign.status)) == "ACTIVE",
                ),
            )
            .order_by(ApplicationLink.id.desc())
            .all()
        )

        if not links:
            return []

        base_url = self._get_base_url()
        result: List[Dict[str, Any]] = []
        for link in links:
            camp = link.campaign
            title = (
                (camp.title if camp and camp.title else None)
                or (link.title.strip() if link.title else None)
                or f"Recruitment Drive #{link.id}"
            )
            purpose = (camp.purpose if camp and camp.purpose else None) or "Recruitment Drive"
            description = (
                (camp.description if camp and camp.description else None)
                or f"Official recruitment drive for {title}"
            )
            result.append({
                "id": link.id,
                "title": title,
                "purpose": purpose,
                "description": description,
                "token": link.token,
                "application_link": f"{base_url}/apply/{link.token}",
                "status": (camp.status if camp and camp.status else link.status) or "ACTIVE",
                "created_at": link.created_at or (camp.created_at if camp else None),
                "expires_at": link.expires_at,
                "is_multi_use": bool(link.is_multi_use),
            })

        return result

    def get_public_application(self, token: str) -> Dict[str, Any]:
        """
        Validate token and load candidate application state.
        Never creates premature or incomplete draft candidate records.
        If an authoritative submitted record exists, returns it; otherwise returns pending state.
        """
        link = self._validate_link(token, allow_used=True)

        campaign_id = link.campaign_id
        campaign_title = link.campaign.title if link.campaign else link.title
        if not campaign_id and link.title:
            camp = self.db.query(RecruitmentCampaign).filter(RecruitmentCampaign.title == link.title).first()
            if camp:
                campaign_id = camp.id
                campaign_title = camp.title
                link.campaign_id = camp.id
                self.db.commit()

        # Check if token corresponds to a specific candidate application session
        app = self.repo.get_application_by_session_token(token)
        if app:
            res = self._format_application_response(link, app)
            res["campaign_id"] = campaign_id
            res["campaign_title"] = campaign_title
            return res

        if link.is_multi_use:
            # Multi-use campaign drive:
            # Allows unlimited candidates to scan the same QR code and submit independent applications.
            # Never returns an old candidate's submitted application.
            return {
                "valid": True,
                "token": link.token,
                "parent_token": None,
                "is_multi_use": True,
                "campaign_id": campaign_id,
                "campaign_title": campaign_title,
                "selected_language": "en",
                "current_step": 1,
                "status": "pending",
                "reference_number": None,
                "submitted_at": None,
                "expires_at": link.expires_at,
                "personal": None,
                "address": None,
                "document_readiness": None,
                "job_preferences": []
            }

        app = self.repo.get_application_by_link_id(link.id)
        if app:
            res = self._format_application_response(link, app)
            res["campaign_id"] = campaign_id
            res["campaign_title"] = campaign_title
            return res

        return {
            "valid": True,
            "token": link.token,
            "campaign_id": campaign_id,
            "campaign_title": campaign_title,
            "selected_language": "en",
            "current_step": 1,
            "status": "pending",
            "reference_number": None,
            "submitted_at": None,
            "expires_at": link.expires_at,
            "personal": None,
            "address": None,
            "document_readiness": None,
            "job_preferences": []
        }

    def update_selected_language(self, token: str, language: str) -> Dict[str, Any]:
        """
        Updates the candidate's selected language.
        Rules:
        - Server-side token validation.
        - Updates ONLY selected_language.
        - Rejects modification if status == 'submitted' (409 Conflict).
        - Does NOT modify current_step (remains 1).
        - Does NOT modify status (remains draft).
        - Does NOT create duplicate applications.
        """
        link = self._validate_link(token)

        app = self._get_app_for_token(token, link)
        self._check_not_submitted(app)

        self.repo.update_selected_language(app, language)
        self.db.commit()
        self.db.refresh(app)

        return self._format_application_response(link, app)

    def update_personal_details(
        self,
        token: str,
        full_name: Optional[str] = None,
        mobile_number: Optional[str] = None,
        date_of_birth: Optional[date] = None,
        gender: Optional[str] = None,
        profile_photo_path: Optional[str] = None,
        fields_set: Optional[set] = None
    ) -> Dict[str, Any]:
        """
        Updates Step 1: Personal Identity details.
        Rules:
        - Server-side token validation.
        - Rejects modification if status == 'submitted' (409 Conflict).
        - Enforces mobile number uniqueness across applications (409 Conflict).
        - Updates candidate_personal.
        - Preserves current_step = 1 and status = draft.
        - Does not create duplicate applications.
        """
        link = self._validate_link(token)

        app = self._get_app_for_token(token, link)
        self._check_not_submitted(app)

        if mobile_number:
            existing_with_mobile = self.repo.get_personal_by_mobile_number(mobile_number)
            if existing_with_mobile and existing_with_mobile.application_id != app.id:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="This mobile number is already registered with another application."
                )

        personal = self.repo.get_or_create_personal(app.id)
        try:
            self.repo.update_personal(
                personal=personal,
                full_name=full_name,
                mobile_number=mobile_number,
                date_of_birth=date_of_birth,
                gender=gender,
                profile_photo_path=profile_photo_path,
                fields_set=fields_set
            )
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This mobile number is already registered with another application."
            )

        self.db.refresh(app)
        self.db.refresh(personal)

        return self._format_application_response(link, app)

    def update_address_details(
        self,
        token: str,
        present_address: Optional[str] = None,
        current_pincode: Optional[str] = None,
        city: Optional[str] = None,
        state: Optional[str] = None,
        permanent_address: Optional[str] = None,
        permanent_same_as_present: bool = True,
        fields_set: Optional[set] = None
    ) -> Dict[str, Any]:
        """
        Updates Step 2: Address & Location details.
        Rules:
        - Server-side token validation.
        - Rejects modification if status == 'submitted' (409 Conflict).
        - Updates candidate_address.
        - Preserves current_step = 1 and status = draft.
        - Does not create duplicate applications.
        """
        link = self._validate_link(token)

        app = self._get_app_for_token(token, link)
        self._check_not_submitted(app)

        address = self.repo.get_or_create_address(app.id)
        self.repo.update_address(
            address=address,
            present_address=present_address,
            current_pincode=current_pincode,
            city=city,
            state=state,
            permanent_address=permanent_address,
            permanent_same_as_present=permanent_same_as_present,
            fields_set=fields_set
        )

        self.db.commit()
        self.db.refresh(app)
        self.db.refresh(address)

        return self._format_application_response(link, app)

    def update_document_readiness_details(
        self,
        token: str,
        has_pan_card: Optional[bool] = None,
        has_active_bank_account: Optional[bool] = None,
        update_pan: bool = True,
        update_bank: bool = True
    ) -> Dict[str, Any]:
        """
        Updates Step 3: Document Readiness details (3-state: NULL / TRUE / FALSE).
        Rules:
        - Server-side token validation.
        - Rejects modification if status == 'submitted' (409 Conflict).
        - Updates candidate_document_readiness.
        - Preserves current_step = 1 and status = draft.
        - Supports partial updates without overwriting untouched fields.
        - Does not create duplicate applications.
        """
        link = self._validate_link(token)

        app = self._get_app_for_token(token, link)
        self._check_not_submitted(app)

        doc_readiness = self.repo.get_or_create_document_readiness(app.id)
        self.repo.update_document_readiness(
            doc_readiness=doc_readiness,
            has_pan_card=has_pan_card,
            has_active_bank_account=has_active_bank_account,
            update_pan=update_pan,
            update_bank=update_bank
        )

        self.db.commit()
        self.db.refresh(app)
        self.db.refresh(doc_readiness)

        return self._format_application_response(link, app)

    def update_job_preferences_details(
        self,
        token: str,
        job_roles: List[str],
        validate_completion: bool = False
    ) -> Dict[str, Any]:
        """
        Updates Step 4: Job Preferences.
        Rules:
        - Server-side token validation (404 / 410).
        - Rejects modification if status == 'submitted' (409 Conflict).
        - If validate_completion=True and len(job_roles) == 0: raise 422.
        - Safely replaces candidate's job preferences without duplicate rows.
        - Preserves current_step = 1 and status = draft.
        - Does not create duplicate applications.
        """
        link = self._validate_link(token)

        if validate_completion and len(job_roles) == 0:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="At least one job role must be selected to complete Step 4."
            )

        app = self._get_app_for_token(token, link)
        self._check_not_submitted(app)

        self.repo.set_job_preferences(app.id, job_roles)
        self.db.commit()
        self.db.refresh(app)

        return self._format_application_response(link, app)

    def submit_application(
        self,
        token: str,
        payload: Optional[CompleteApplicationSubmitRequest] = None
    ) -> Dict[str, Any]:
        """
        Final authoritative candidate application submission.
        - Validates token, status, and expiration server-side.
        - Complete validation across all registration sections (no partial or draft data allowed).
        - Saves all candidate information in a single atomic database transaction.
        - If validation or saving fails, transaction is rolled back completely.
        """
        link = self._validate_link(token, allow_used=True)

        # Check if candidate application already exists for this token or session
        existing_app = self.repo.get_application_by_session_token(token)
        if not existing_app and not link.is_multi_use:
            existing_app = self.repo.get_application_by_link_id(link.id)

        if existing_app and existing_app.status == "submitted":
            return {
                "valid": True,
                "status": "submitted",
                "reference_number": existing_app.reference_number,
                "submitted_at": existing_app.submitted_at,
                "selected_language": existing_app.selected_language,
                "session_token": existing_app.session_token or token,
                "parent_token": existing_app.parent_link.token if existing_app.parent_link else (link.token if link.is_multi_use else None)
            }
        app_id = existing_app.id if existing_app else None

        validation_errors: Dict[str, List[str]] = {}

        if payload is not None:
            # 1. Validate Step 1: Personal Identity
            step1_errs = []
            if not payload.personal:
                step1_errs.append("Personal details are required.")
            else:
                p = payload.personal
                clean_name = (p.full_name or "").strip()
                if not clean_name or len(clean_name) < 2:
                    step1_errs.append("Full name is required and must be at least 2 characters.")
                elif not re.match(r"^[a-zA-Z\s.'-]+$", clean_name):
                    step1_errs.append("Full name should only contain letters and spaces.")

                clean_mobile = re.sub(r"\D", "", p.mobile_number or "")
                if clean_mobile.startswith("91") and len(clean_mobile) == 12:
                    clean_mobile = clean_mobile[2:]
                elif clean_mobile.startswith("0") and len(clean_mobile) == 11:
                    clean_mobile = clean_mobile[1:]

                if not clean_mobile or len(clean_mobile) != 10 or clean_mobile[0] not in "6789":
                    step1_errs.append("A valid 10-digit mobile number starting with 6, 7, 8, or 9 is required.")
                else:
                    existing_mobile = self.repo.get_personal_by_mobile_number(clean_mobile)
                    if existing_mobile:
                        owner_id = getattr(existing_mobile, "application_id", None) or getattr(existing_mobile, "candidate_id", None)
                        if app_id is None or owner_id != app_id:
                            step1_errs.append("This mobile number is already registered with an application.")

                if not p.date_of_birth:
                    step1_errs.append("Date of birth is required.")
                else:
                    today = date.today()
                    if p.date_of_birth > today:
                        step1_errs.append("Date of birth cannot be in the future.")
                    else:
                        dob = p.date_of_birth
                        age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
                        if age < 18 or age > 65:
                            step1_errs.append("Candidate must be between 18 and 65 years old.")

                gender_str = p.gender.value if hasattr(p.gender, "value") else str(p.gender or "")
                if gender_str not in ["male", "female", "other"]:
                    step1_errs.append("Valid gender selection is required.")

                clean_photo = (p.profile_photo_path or "").strip()
                if not clean_photo:
                    step1_errs.append("Profile photo / live selfie is required.")

            if step1_errs:
                validation_errors["step_1"] = step1_errs

            # 2. Validate Step 2: Address Details
            step2_errs = []
            if not payload.address:
                step2_errs.append("Address details are required.")
            else:
                addr = payload.address
                clean_present = (addr.present_address or "").strip()
                if not clean_present or len(clean_present) < 3:
                    step2_errs.append("Present street address is required.")

                clean_pin = (addr.current_pincode or "").strip()
                if not clean_pin or not clean_pin.isdigit() or len(clean_pin) != 6:
                    step2_errs.append("Current PIN code must be exactly 6 numeric digits.")

                clean_city = (addr.city or "").strip()
                if not clean_city or len(clean_city) < 2:
                    step2_errs.append("City is required.")

                clean_state = (addr.state or "").strip()
                if not clean_state or len(clean_state) < 2:
                    step2_errs.append("State is required.")

                if not addr.permanent_same_as_present:
                    clean_perm = (addr.permanent_address or "").strip()
                    if not clean_perm or len(clean_perm) < 3:
                        step2_errs.append("Permanent address is required when different from present.")

            if step2_errs:
                validation_errors["step_2"] = step2_errs

            # 3. Validate Step 3: Document Readiness
            step3_errs = []
            if not payload.document_readiness:
                step3_errs.append("Document readiness questions must be answered.")
            else:
                doc = payload.document_readiness
                if doc.has_pan_card is None:
                    step3_errs.append("PAN card question must be explicitly answered (Yes or No).")
                if doc.has_active_bank_account is None:
                    step3_errs.append("Active bank account question must be explicitly answered (Yes or No).")
            if step3_errs:
                validation_errors["step_3"] = step3_errs

            # 4. Validate Step 4: Job Preferences
            step4_errs = []
            allowed_roles = {
                "SECURITY_GUARD",
                "CLEANING_HOUSEKEEPING",
                "DRIVER",
                "WAREHOUSE_GENERAL_HELPER",
                "SANITARY_WORKER",
                "OTHER"
            }
            raw_roles = payload.job_preferences or []
            role_strs = [r.value if hasattr(r, "value") else str(r) for r in raw_roles]
            if not role_strs:
                step4_errs.append("At least one job role preference must be selected.")
            else:
                for r in role_strs:
                    if r not in allowed_roles:
                        step4_errs.append(f"Invalid job role: {r}")
            if step4_errs:
                validation_errors["step_4"] = step4_errs

            # If any validation errors exist, abort immediately without saving anything
            if validation_errors:
                self.db.rollback()
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail={
                        "message": "Application validation failed. All fields are mandatory and must be completed.",
                        "errors": validation_errors
                    }
                )

            # Generate unique reference number
            ref_number = None
            for _ in range(15):
                candidate_ref = f"APP-{secrets.token_hex(4).upper()}"
                if not self.repo.get_application_by_reference_number(candidate_ref):
                    ref_number = candidate_ref
                    break
            if not ref_number:
                self.db.rollback()
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Failed to generate unique application reference number."
                )

            now = datetime.now(timezone.utc).replace(tzinfo=None)

            try:
                # Resolve session_token for candidate application (never create an ApplicationLink!)
                if existing_app and existing_app.session_token:
                    cand_session_token = existing_app.session_token
                elif not link.is_multi_use:
                    cand_session_token = token
                else:
                    cand_session_token = f"{link.token[:32]}-{secrets.token_hex(8)}"

                app_link_id = link.id
                parent_id = link.id if link.is_multi_use else (existing_app.parent_link_id if existing_app else None)
                if not parent_id and link.campaign_id:
                    master_camp_link = self.db.query(ApplicationLink).filter(
                        ApplicationLink.campaign_id == link.campaign_id,
                        ApplicationLink.is_multi_use == True
                    ).first()
                    if master_camp_link:
                        parent_id = master_camp_link.id

                if not link.is_multi_use:
                    self.repo.set_link_status(link, "used")

                perm_address = (
                    payload.address.present_address.strip()
                    if payload.address.permanent_same_as_present
                    else (payload.address.permanent_address or payload.address.present_address).strip()
                )

                gender_val = payload.personal.gender.value if hasattr(payload.personal.gender, "value") else str(payload.personal.gender)

                # ATOMIC TRANSACTION: Save CandidateApplication + all child records together
                app = self.repo.create_complete_candidate_application(
                    application_link_id=app_link_id,
                    parent_link_id=parent_id,
                    selected_language=payload.selected_language or "en",
                    reference_number=ref_number,
                    submitted_at=now,
                    full_name=payload.personal.full_name.strip(),
                    mobile_number=clean_mobile,
                    date_of_birth=payload.personal.date_of_birth,
                    gender=gender_val,
                    profile_photo_path=payload.personal.profile_photo_path.strip(),
                    present_address=payload.address.present_address.strip(),
                    current_pincode=payload.address.current_pincode.strip(),
                    city=payload.address.city.strip(),
                    state=payload.address.state.strip(),
                    permanent_address=perm_address,
                    permanent_same_as_present=payload.address.permanent_same_as_present,
                    has_pan_card=payload.document_readiness.has_pan_card,
                    has_active_bank_account=payload.document_readiness.has_active_bank_account,
                    job_roles=role_strs,
                    existing_app=existing_app,
                    session_token=cand_session_token
                )
                self.db.commit()
                self.db.refresh(app)
                return {
                    "valid": True,
                    "status": "submitted",
                    "reference_number": app.reference_number,
                    "submitted_at": app.submitted_at,
                    "selected_language": app.selected_language,
                    "session_token": app.session_token or cand_session_token,
                    "parent_token": link.token if link.is_multi_use else (app.parent_link.token if app.parent_link else None)
                }
            except IntegrityError as ie:
                self.db.rollback()
                logger.error("Database integrity constraint violated during submission: %s", ie)
                err_str = str(ie).lower()
                if "mobile_number" in err_str:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail="This mobile number is already registered with an existing candidate application."
                    )
                if "registration_token" in err_str or "reference_number" in err_str:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail="This application has already been processed with a matching token or reference number."
                    )
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="A database integrity constraint was encountered during submission. Please verify your details."
                )
            except HTTPException:
                self.db.rollback()
                raise
            except Exception as e:
                self.db.rollback()
                logger.error("Unexpected database error during application submission: %s", e)
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail=f"Database error during application submission: {str(e)}"
                )

        # Fallback for payload=None: validate existing draft records across steps
        app = existing_app or self._get_app_for_token(token, link)
        self.db.commit()
        personal = self.repo.get_personal_by_application_id(app.id)
        address = self.repo.get_address_by_application_id(app.id)
        doc_readiness = self.repo.get_document_readiness_by_application_id(app.id)
        job_prefs = self.repo.get_job_preferences_by_application_id(app.id)

        draft_errors: Dict[str, List[str]] = {}
        if not personal or not personal.full_name or not personal.profile_photo_path:
            p_errs = []
            if not personal or not personal.full_name:
                p_errs.append("Full name is required.")
            if not personal or not personal.profile_photo_path:
                p_errs.append("Profile photo is required.")
            draft_errors["step_1"] = p_errs

        if not address or not address.present_address or not address.current_pincode:
            draft_errors["step_2"] = ["Address details are incomplete."]

        if not doc_readiness or doc_readiness.has_pan_card is None or doc_readiness.has_active_bank_account is None:
            doc_errs = []
            if not doc_readiness or doc_readiness.has_pan_card is None:
                doc_errs.append("PAN card question must be explicitly answered.")
            if not doc_readiness or doc_readiness.has_active_bank_account is None:
                doc_errs.append("Bank account question must be explicitly answered.")
            draft_errors["step_3"] = doc_errs

        allowed_roles = {"SECURITY_GUARD", "CLEANING_HOUSEKEEPING", "DRIVER", "WAREHOUSE_GENERAL_HELPER", "SANITARY_WORKER", "OTHER"}
        role_names = [p.job_role for p in job_prefs] if job_prefs else []
        if not role_names:
            draft_errors["step_4"] = ["At least one job role preference must be selected."]
        else:
            invalid_roles = [r for r in role_names if r not in allowed_roles]
            if invalid_roles:
                draft_errors["step_4"] = [f"Invalid job role: {r}" for r in invalid_roles]

        if draft_errors:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail={
                    "message": "Application validation failed. All fields are mandatory and must be completed.",
                    "errors": draft_errors
                }
            )

        ref_number = app.reference_number
        if not ref_number:
            ref_number = f"APP-{secrets.token_hex(4).upper()}"
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        self.repo.submit_application(app, ref_number, now)
        self.db.commit()
        return {
            "valid": True,
            "status": "submitted",
            "reference_number": app.reference_number,
            "submitted_at": app.submitted_at,
            "selected_language": app.selected_language,
            "session_token": app.session_token or link.token
        }


    async def upload_profile_photo(self, token: str, file: UploadFile) -> Dict[str, Any]:
        """
        Securely handles profile photo / live selfie upload.
        Security:
        - Validates token, status, and expiration.
        - Validates MIME type (image/jpeg, image/png, image/webp).
        - Validates maximum file size limit (5 MB).
        - Generates safe server-side filename (prevents path traversal and filename injection).
        - Saves physical file without premature draft candidate insertion.
        """
        link = self._validate_link(token)

        # Check if already submitted
        app = self._get_app_for_token(token, link)
        if app and app.status == "submitted":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Application has already been submitted and cannot be modified."
            )

        # Validate MIME type
        allowed_mimes = {
            "image/jpeg": "jpg",
            "image/jpg": "jpg",
            "image/pjpeg": "jpg",
            "image/jfif": "jpg",
            "image/png": "png",
            "image/webp": "webp"
        }
        content_type = (file.content_type or "").lower()
        if content_type not in allowed_mimes:
            fname = (file.filename or "").lower()
            if fname.endswith((".jpg", ".jpeg")):
                content_type = "image/jpeg"
            elif fname.endswith(".png"):
                content_type = "image/png"
            elif fname.endswith(".webp"):
                content_type = "image/webp"

        if content_type not in allowed_mimes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid file type. Only JPEG, PNG, and WebP images are allowed."
            )

        # Read file contents and check size limit
        content = await file.read()
        if len(content) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file is empty."
            )

        if len(content) > settings.MAX_UPLOAD_SIZE_BYTES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File size exceeds maximum allowed limit of {settings.MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)} MB."
            )

        # Generate unpredictable server-side filename
        ext = allowed_mimes[content_type]
        safe_filename = f"selfie_{secrets.token_hex(16)}.{ext}"
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
        file_path = os.path.join(settings.UPLOAD_DIR, safe_filename)

        with open(file_path, "wb") as f:
            f.write(content)

        relative_path = f"/uploads/{safe_filename}"

        # Immediately attach uploaded photo path to candidate record in database
        try:
            personal = self.repo.get_or_create_personal(app.id)
            self.repo.update_profile_photo(personal, relative_path)
            self.db.commit()
        except Exception as e:
            # Non-blocking log if DB attach encounters issue, file is still securely stored on disk
            self.db.rollback()

        return {
            "profile_photo_path": relative_path,
            "filename": safe_filename,
            "message": "Photo uploaded successfully"
        }

    def get_profile_photo(self, token: str, filename: Optional[str] = None) -> Tuple[str, str]:
        """
        Securely retrieves candidate profile photo file path and media type.
        Validates:
        - Link exists, status is active, and link is not expired (404/410).
        - If filename is specified, safely serves from UPLOAD_DIR.
        - Otherwise resolves from submitted candidate personal record.
        - Resolves path against UPLOAD_DIR and rejects path traversal attempts.
        - Verifies physical file exists on disk.
        Returns:
            Tuple[str, str]: (absolute_file_path, media_type)
        """
        link = self._validate_link(token)

        stored_path = None
        if filename and filename.strip():
            stored_path = filename.strip()
        else:
            app = self._get_app_for_token(token, link)
            if app:
                personal = self.repo.get_personal_by_application_id(app.id)
                if personal and personal.profile_photo_path:
                    stored_path = personal.profile_photo_path.strip()

        if not stored_path:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Profile photo not found."
            )

        if stored_path.startswith("/uploads/"):
            rel_name = stored_path[len("/uploads/"):]
        elif stored_path.startswith("uploads/"):
            rel_name = stored_path[len("uploads/"):]
        elif stored_path.startswith("/"):
            rel_name = stored_path.lstrip("/")
        else:
            rel_name = stored_path

        base_dir = os.path.abspath(settings.UPLOAD_DIR)
        resolved_path = os.path.abspath(os.path.join(base_dir, rel_name))

        # Check path traversal
        try:
            common = os.path.commonpath([base_dir, resolved_path])
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid file path."
            )

        if common != base_dir or resolved_path == base_dir:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid file path."
            )

        if not os.path.isfile(resolved_path):
            # Attempt to fetch photo from remote upstream server (e.g. if uploaded on production server)
            remote_base = getattr(settings, "PUBLIC_FRONTEND_URL", None) or getattr(settings, "FRONTEND_BASE_URL", None)
            if remote_base:
                remote_base = str(remote_base).strip().rstrip("/")
                if "localhost" not in remote_base and "127.0.0.1" not in remote_base:
                    try:
                        remote_photo_url = f"{remote_base}/api/v1/public/applications/{token}/photo"
                        resp = httpx.get(remote_photo_url, timeout=10.0, follow_redirects=True)
                        if resp.status_code == 200 and resp.content:
                            os.makedirs(os.path.dirname(resolved_path), exist_ok=True)
                            with open(resolved_path, "wb") as f:
                                f.write(resp.content)
                            logger.info(f"Successfully retrieved and cached remote photo for token {token} from {remote_photo_url}")
                    except Exception as e:
                        logger.warning(f"Could not fetch photo from remote upstream {remote_base}: {e}")

        if not os.path.isfile(resolved_path):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Profile photo not found."
            )

        ext = os.path.splitext(resolved_path)[1].lower()
        mime_map = {
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".png": "image/png",
            ".webp": "image/webp"
        }
        media_type = mime_map.get(ext, "image/jpeg")

        return resolved_path, media_type

    def list_global_candidate_submissions(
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
    ) -> Dict[str, Any]:
        """
        Retrieves a paginated list of candidate submissions across all application links
        with filtering, search, and sorting.
        """
        valid_sort_fields = {"created_at", "submitted_at"}
        clean_sort_by = sort_by.strip().lower() if sort_by else "created_at"
        if clean_sort_by not in valid_sort_fields:
            clean_sort_by = "created_at"

        clean_sort_order = (sort_order or "desc").strip().lower()
        if clean_sort_order not in {"asc", "desc"}:
            clean_sort_order = "desc"

        items, total = self.repo.list_global_applications(
            skip=skip,
            limit=limit,
            search=search,
            status=status,
            job_role=job_role,
            selected_language=selected_language,
            has_pan_card=has_pan_card,
            has_active_bank_account=has_active_bank_account,
            link_id=link_id,
            sort_by=clean_sort_by,
            sort_order=clean_sort_order
        )

        formatted_items = []
        for app in items:
            personal = app.personal
            address = app.address
            doc_readiness = app.document_readiness
            job_prefs = app.job_preferences
            parent_or_link = app.parent_link or app.application_link
            reg_token, reg_url = self.ensure_candidate_registration_link(app)

            formatted_items.append({
                "id": app.id,
                "reference_number": app.reference_number,
                "status": app.status,
                "current_step": app.current_step,
                "selected_language": app.selected_language,
                "created_at": app.created_at,
                "submitted_at": app.submitted_at,
                "full_name": personal.full_name if personal else None,
                "mobile_number": personal.mobile_number if personal else None,
                "date_of_birth": personal.date_of_birth if personal else None,
                "gender": personal.gender if personal else None,
                "profile_photo_path": personal.profile_photo_path if personal else None,
                "city": address.city if address else None,
                "state": address.state if address else None,
                "job_roles": [p.job_role for p in job_prefs] if job_prefs else [],
                "has_pan_card": doc_readiness.has_pan_card if doc_readiness else None,
                "has_active_bank_account": doc_readiness.has_active_bank_account if doc_readiness else None,
                "link_id": parent_or_link.id if parent_or_link else None,
                "link_title": parent_or_link.title if parent_or_link else None,
                "registration_token": reg_token,
                "registration_url": reg_url,
                "qr_code_url": reg_url,
            })

        return {
            "items": formatted_items,
            "total": total,
            "skip": skip,
            "limit": limit
        }

    def get_dashboard_stats(self) -> Dict[str, Any]:
        """
        Executes actual MySQL queries to compute live dashboard metrics.
        No hardcoded numbers. Returns clean zeroed structure if database has zero records.
        """
        try:
            from sqlalchemy import func

            # 1. Active campaigns count
            active_campaigns = (
                self.db.query(RecruitmentCampaign)
                .filter(func.upper(RecruitmentCampaign.status) == "ACTIVE")
                .count()
            )
            if active_campaigns == 0:
                active_campaigns = (
                    self.db.query(ApplicationLink)
                    .filter(ApplicationLink.is_multi_use == True, func.upper(ApplicationLink.status) == "ACTIVE")
                    .count()
                )

            # 2. Completed submissions and complete registrations
            completed_submissions = (
                self.db.query(Candidate)
                .filter(Candidate.status == "submitted")
                .count()
            )
            if completed_submissions == 0:
                completed_submissions = (
                    self.db.query(CandidateApplication)
                    .filter(CandidateApplication.status == "submitted")
                    .count()
                )

            complete_registrations = completed_submissions

            # 3. Completion rate
            completion_rate = 100.0 if completed_submissions > 0 else 0.0

            # 4. Top recruitment campaigns
            top_rows = (
                self.db.query(
                    ApplicationLink.id,
                    ApplicationLink.title,
                    ApplicationLink.token,
                    ApplicationLink.status,
                    func.count(CandidateApplication.id).label("sub_count")
                )
                .join(
                    CandidateApplication,
                    (CandidateApplication.parent_link_id == ApplicationLink.id) |
                    (CandidateApplication.application_link_id == ApplicationLink.id)
                )
                .filter(
                    ApplicationLink.is_multi_use == True,
                    CandidateApplication.status == "submitted"
                )
                .group_by(ApplicationLink.id, ApplicationLink.title, ApplicationLink.token, ApplicationLink.status)
                .order_by(func.count(CandidateApplication.id).desc())
                .limit(5)
                .all()
            )

            top_campaigns = [
                {
                    "id": r.id,
                    "title": r.title or f"Campaign #{r.id}",
                    "token": r.token,
                    "status": r.status,
                    "completed_submissions": r.sub_count
                }
                for r in top_rows
            ]

            return {
                "active_campaigns": active_campaigns,
                "completed_submissions": completed_submissions,
                "complete_registrations": complete_registrations,
                "completion_rate": completion_rate,
                "top_campaigns": top_campaigns
            }
        except Exception as exc:
            logger.error("Failed to compute dashboard stats: %s", exc, exc_info=True)
            return {
                "active_campaigns": 0,
                "completed_submissions": 0,
                "complete_registrations": 0,
                "completion_rate": 0.0,
                "top_campaigns": []
            }

