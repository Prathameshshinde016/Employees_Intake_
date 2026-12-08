from contextlib import asynccontextmanager
import logging
import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import settings
from app.core.database import SessionLocal
from app.core.network import is_private_or_local_host
from app.middleware.timing import ProcessTimeMiddleware
from app.api.routes import api_router

logging.basicConfig(level=settings.LOG_LEVEL)
logger = logging.getLogger("employee_intake")


class PublicTunnelSecurityMiddleware(BaseHTTPMiddleware):
    """
    Enforces strict boundary on public tunnel requests (4G/5G/internet traffic):
    - Allows ONLY candidate onboarding APIs (/api/v1/public/*), session resolution,
      and minimal health checks.
    - Blocks administrative APIs (/api/v1/candidates, /api/v1/application-links CRUD/status,
      /api/v1/auth) and interactive API docs (/docs, /redoc, /openapi.json).
    Localhost and private LAN requests remain completely unrestricted for recruiters.
    """

    PUBLIC_ALLOWED_PREFIXES = (
        f"{settings.API_V1_STR}/public/",
        f"{settings.API_V1_STR}/public",
        f"{settings.API_V1_STR}/application-links/resolve-session/",
        f"{settings.API_V1_STR}/health",
    )

    async def dispatch(self, request: Request, call_next):
        raw_host = request.headers.get("x-forwarded-host") or request.headers.get("host") or ""
        hostname = raw_host.split(",")[0].strip().split(":")[0].lower()

        if hostname and not is_private_or_local_host(hostname):
            path = request.url.path.rstrip("/") or "/"
            if not (
                path == "/"
                or path == f"{settings.API_V1_STR}/health"
                or path == f"{settings.API_V1_STR}/public"
                or path.startswith(f"{settings.API_V1_STR}/public/")
                or path.startswith(f"{settings.API_V1_STR}/application-links/resolve-session/")
            ):
                logger.warning(
                    "[TUNNEL_SECURITY] Blocked external request to restricted path '%s' from host '%s'",
                    path,
                    hostname,
                )
                return JSONResponse(
                    status_code=403,
                    content={"detail": "Administrative endpoints are not accessible over the public candidate tunnel."},
                )

        return await call_next(request)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Verify database connection on startup
    logger.info("Initializing Employee Intake System API...")
    db = SessionLocal()
    try:
        res = db.execute(text("SELECT DATABASE()")).scalar()
        logger.info("Successfully connected to database: %s", res)
    except Exception as exc:
        logger.error("Database connection check failed on startup: %s", exc)
    finally:
        db.close()
    yield
    logger.info("Shutting down Employee Intake System API...")


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Backend API for Employee Intake System",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# Middleware
app.add_middleware(PublicTunnelSecurityMiddleware)
app.add_middleware(ProcessTimeMiddleware)

# CORS configuration - Allow web/mobile origins (public tunnel, LAN IP, localhost, and domains)
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://.*$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    allow_private_network=True,
)

# Ensure upload directory exists
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
# NOTE (Phase 4.2 Security Fix): Public StaticFiles mount for /uploads has been removed.
# Candidate profile photos are strictly accessed via token-authenticated GET /api/v1/public/applications/{token}/photo


# API Routes
app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/", tags=["Root"])
def root():
    return {
        "project": settings.APP_NAME,
        "version": "1.0.0",
        "status": "running",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8004, reload=True)
