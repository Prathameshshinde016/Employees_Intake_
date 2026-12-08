from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.dependencies.database import get_db
from app.core.config import settings
from app.core.network import (
    get_lan_ip,
    get_tunnel_url,
    get_public_frontend_base_url,
    is_private_or_local_host,
)

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("", status_code=status.HTTP_200_OK)
def health_check(request: Request, db: Session = Depends(get_db)):
    """
    Health check endpoint verifying API & database availability.
    On external public tunnel requests, returns minimal health status only without
    exposing internal LAN IPs, environment names, or database schema details.
    """
    raw_host = request.headers.get("x-forwarded-host") or request.headers.get("host") or "localhost"
    hostname = raw_host.split(",")[0].strip().split(":")[0].lower()
    is_external = not is_private_or_local_host(hostname)

    try:
        result = db.execute(text("SELECT 1 AS alive, DATABASE() AS current_db")).mappings().first()
        if is_external:
            return {
                "status": "healthy" if (result and result["alive"] == 1) else "degraded",
            }

        lan_ip = get_lan_ip()
        tunnel_url = get_tunnel_url()
        public_base_url = get_public_frontend_base_url(
            configured_public_url=settings.PUBLIC_FRONTEND_URL,
            configured_base_url=settings.FRONTEND_BASE_URL,
            frontend_port=settings.FRONTEND_PORT,
        )
        return {
            "status": "healthy",
            "app_name": settings.APP_NAME,
            "environment": settings.ENVIRONMENT,
            "server_lan_ip": lan_ip,
            "frontend_port": settings.FRONTEND_PORT,
            "tunnel_public_url": tunnel_url,
            "ngrok_public_url": tunnel_url,
            "public_base_url": public_base_url,
            "database": {
                "connected": bool(result and result["alive"] == 1),
                "active_database": result["current_db"] if result else None,
            },
        }
    except Exception as exc:
        if is_external:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Service temporarily unavailable.",
            )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database connection failed: {str(exc)}",
        )
