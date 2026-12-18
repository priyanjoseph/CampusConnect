import logging
from datetime import datetime, timezone
from urllib.parse import urlparse
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from backend.app.core.database import get_db
from backend.app.core.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Health & System"])


def _extract_safe_db_metadata() -> dict:
    """Extract non-sensitive DB metadata without exposing credentials or query args."""
    try:
        raw_url = settings.CANONICAL_DATABASE_URL or ""
        parsed = urlparse(raw_url)
        scheme = parsed.scheme or "unknown"
        if scheme.startswith("sqlite"):
            host = "local"
            port = "none"
            db_name = "configured"
        elif parsed.scheme and parsed.netloc:
            host = parsed.hostname or "unknown"
            try:
                port = parsed.port if parsed.port is not None else "default"
            except ValueError:
                port = "invalid"
            db_name = "configured"
        else:
            host = "unknown"
            port = "none"
            db_name = "unknown"

        ssl_enabled = settings.effective_db_ssl_enabled
        ssl_verify = settings.DB_SSL_VERIFY
    except Exception:
        return {
            "scheme": "unknown",
            "host": "unknown",
            "port": "unknown",
            "database": "unknown",
            "ssl_enabled": "unknown",
            "ssl_verify": "unknown",
        }

    return {
        "scheme": scheme,
        "host": host,
        "port": port,
        "database": db_name,
        "ssl_enabled": ssl_enabled,
        "ssl_verify": ssl_verify,
    }


def _extract_safe_db_error_details(exc: Exception) -> tuple[str, str, str]:
    """Return outer exception class, optional DBAPI class, and optional numeric code."""
    outer_type = type(exc).__name__
    orig = getattr(exc, "orig", None)
    dbapi_type = type(orig).__name__ if orig is not None else "none"

    error_code = "none"
    if orig is not None:
        errno = getattr(orig, "errno", None)
        if isinstance(errno, int) and not isinstance(errno, bool):
            error_code = str(errno)
        else:
            orig_args = getattr(orig, "args", ())
            if orig_args and isinstance(orig_args[0], int) and not isinstance(orig_args[0], bool):
                error_code = str(orig_args[0])

    return outer_type, dbapi_type, error_code


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    db_status = "CONNECTED"
    try:
        db.execute(text("SELECT 1"))
    except Exception as e:
        outer_type, dbapi_type, error_code = _extract_safe_db_error_details(e)
        meta = _extract_safe_db_metadata()
        logger.warning(
            "Database health check failed: outer_exception=%s dbapi_exception=%s error_code=%s "
            "scheme=%s host=%s port=%s db=%s db_ssl_enabled=%s db_ssl_verify=%s",
            outer_type,
            dbapi_type,
            error_code,
            meta["scheme"],
            meta["host"],
            meta["port"],
            meta["database"],
            meta["ssl_enabled"],
            meta["ssl_verify"],
        )
        db_status = "ERROR" if settings.is_production else f"ERROR: {outer_type}"

    redis_status = "STANDALONE_FALLBACK"
    if settings.REDIS_URL:
        try:
            import redis
            r = redis.from_url(settings.REDIS_URL, socket_connect_timeout=1, socket_timeout=1)
            r.ping()
            redis_status = "CONNECTED"
        except Exception:
            redis_status = "UNAVAILABLE" if settings.is_production else "STANDALONE_FALLBACK (In-memory)"

    return {
        "status": "HEALTHY" if db_status == "CONNECTED" else "DEGRADED",
        "service": "CampusConnect Enterprise ERP Gateway",
        "version": settings.VERSION,
        "database": db_status,
        "redis": redis_status,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }

@router.get("/system/info")
def system_info():
    return {
        "project": settings.PROJECT_NAME,
        "phase": "PHASE 1 (Foundation, Multi-Campus IAM, RBAC, Core DB Schema & Stakeholder Shells)",
        "tech_stack": {
            "backend_rest": "Python 3.11 / FastAPI / Pydantic v2 / SQLAlchemy 2.0",
            "backend_core": "Java 21 / Spring Boot 3.3.0 / Spring Security / Hibernate",
            "database": "MySQL 8.0 (Production) / SQLite Dual-Mode (Embedded Dev)",
            "cache": "Redis 7 (ElastiCache)",
            "frontend": "React 19 / TypeScript / Vite 9 / Tailwind CSS",
            "cloud": "AWS ECS Fargate / RDS Multi-AZ / S3 / CloudFront"
        },
        "stakeholders": [
            "Super Admin (Cross-campus governance)",
            "School Admin / Principal (Campus operations)",
            "Teacher (Classroom & attendance)",
            "Parent (Embedded Child Learning View - No standalone student portal)",
            "Accountant / HR (Fee billing & payroll)"
        ]
    }

