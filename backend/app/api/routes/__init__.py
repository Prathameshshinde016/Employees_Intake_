from fastapi import APIRouter
from app.api.routes.health import router as health_router
from app.api.routes.auth import router as auth_router
from app.api.routes.application_links import router as application_links_router
from app.api.routes.candidates import router as candidates_router
from app.api.routes.public_application import router as public_application_router, campaigns_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(application_links_router)
api_router.include_router(candidates_router)
api_router.include_router(public_application_router)
api_router.include_router(campaigns_router)

__all__ = ["api_router"]
