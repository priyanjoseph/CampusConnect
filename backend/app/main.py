from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from backend.app.core.config import settings
from backend.app.core.database import engine, SessionLocal, Base
from backend.app.models import *  # Import all models to ensure metadata is populated
from backend.app.db.seed import seed_database
from backend.app.db.seed_erp import seed_erp_database
from backend.app.api.v1.api import api_router

def should_bootstrap_database(app_settings=settings) -> bool:
    """Only create tables or seed data in non-test, non-production dev mode when DEV_SEED=true."""
    return (
        app_settings.ENVIRONMENT.strip().lower() != "test"
        and not app_settings.is_production
        and app_settings.DEV_SEED
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    if should_bootstrap_database(settings):
        # 1. Startup (development + DEV_SEED=true only): Create tables if not existing
        print("[LIFESPAN] Creating database schema tables...")
        Base.metadata.create_all(bind=engine)

        # 2. Seed database with core enterprise initial data
        db = SessionLocal()
        try:
            seed_database(db)
            seed_erp_database(db)
        finally:
            db.close()

        print(f"[LIFESPAN] {settings.PROJECT_NAME} initialized successfully!")
    elif settings.ENVIRONMENT.strip().lower() != "test":
        print(f"[LIFESPAN] {settings.PROJECT_NAME} started (schema bootstrap and seeding disabled).")
    yield
    # Shutdown logic
    if settings.ENVIRONMENT.strip().lower() != "test":
        print("[LIFESPAN] Application shutting down cleanly.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Enterprise-grade, AI-powered, multi-campus school management platform.",
    debug=False if settings.is_production else settings.DEBUG,
    docs_url="/docs" if settings.docs_enabled else None,
    redoc_url="/redoc" if settings.docs_enabled else None,
    openapi_url="/openapi.json" if settings.docs_enabled else None,
    lifespan=lifespan
)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    # Prevent internal stack traces or database strings from leaking in responses
    if settings.is_production:
        return JSONResponse(
            status_code=500,
            content={"detail": "An unexpected internal server error occurred."}
        )
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal Server Error: {type(exc).__name__}"}
    )

# Explicit environment-driven CORS configuration (no localhost or '*' in production)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.effective_cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Mount API v1 router
app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "OPERATIONAL",
        "health_check": f"{settings.API_V1_STR}/health",
        "api_v1": settings.API_V1_STR
    }

