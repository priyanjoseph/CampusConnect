import sys
from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from backend.app.core.database import get_db
from backend.app.core.config import settings

router = APIRouter(tags=["Health & System"])

@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    db_status = "CONNECTED"
    try:
        db.execute(text("SELECT 1"))
    except Exception as e:
        db_status = "ERROR" if settings.is_production else f"ERROR: {type(e).__name__}"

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

