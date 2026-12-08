from typing import Optional
from sqlalchemy.orm import Session
from app.repositories.application_repository import ApplicationRepository
from app.models.application_link import ApplicationLink


class ApplicationService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = ApplicationRepository(db)

    def verify_token(self, token: str) -> Optional[ApplicationLink]:
        link = self.repo.get_link_by_token(token)
        if not link or link.status != "active":
            return None
        return link
