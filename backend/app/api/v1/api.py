from fastapi import APIRouter
from backend.app.api.v1.auth import router as auth_router
from backend.app.api.v1.campuses import router as campuses_router
from backend.app.api.v1.users import router as users_router
from backend.app.api.v1.audit_logs import router as audit_logs_router
from backend.app.api.v1.dashboards import router as dashboards_router
from backend.app.api.v1.health import router as health_router
from backend.app.api.v1.core_erp import router as core_erp_router

# Phase 3 Advanced Routers
from backend.app.api.v1.workflows import router as workflows_router
from backend.app.api.v1.communication import router as communication_router
from backend.app.api.v1.reports import router as reports_router
from backend.app.api.v1.ai_assistant import router as ai_assistant_router
from backend.app.api.v1.ai_intelligence import router as ai_intelligence_router

api_router = APIRouter()

api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(campuses_router)
api_router.include_router(users_router)
api_router.include_router(audit_logs_router)
api_router.include_router(dashboards_router)
api_router.include_router(core_erp_router)

# Phase 3
api_router.include_router(workflows_router)
api_router.include_router(communication_router)
api_router.include_router(reports_router)
api_router.include_router(ai_assistant_router)
api_router.include_router(ai_intelligence_router)
