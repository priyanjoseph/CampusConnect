import os
import ssl
from typing import Any, Dict

import certifi
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from backend.app.core.config import settings, Settings


def _resolve_ssl_ca_path(app_settings: Settings) -> str:
    """Resolve and verify existence of the trusted CA bundle path."""
    configured_ca = (app_settings.DB_SSL_CA or "").strip()
    if configured_ca:
        if not os.path.isfile(configured_ca):
            raise ValueError("Database TLS configuration error: DB_SSL_CA file does not exist.")
        return configured_ca
    default_ca = certifi.where()
    if not os.path.isfile(default_ca):
        raise ValueError("Database TLS configuration error: trusted CA bundle could not be located.")
    return default_ca


def build_db_connect_args(target_url: str, app_settings: Settings = settings) -> Dict[str, Any]:
    """Build driver-level connection arguments without exposing credentials."""
    if target_url.startswith("sqlite"):
        return {"check_same_thread": False}

    if not app_settings.effective_db_ssl_enabled:
        return {}

    if app_settings.DB_SSL_VERIFY:
        ca_path = _resolve_ssl_ca_path(app_settings)
        ssl_context = ssl.create_default_context(cafile=ca_path)
        ssl_context.check_hostname = True
        ssl_context.verify_mode = ssl.CERT_REQUIRED
        ssl_context.minimum_version = ssl.TLSVersion.TLSv1_2
    else:
        ssl_context = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
        ssl_context.check_hostname = False
        ssl_context.verify_mode = ssl.CERT_NONE
        ssl_context.minimum_version = ssl.TLSVersion.TLSv1_2

    return {"ssl": ssl_context}


def create_db_engine(target_url: str, app_settings: Settings = settings):
    """Create SQLAlchemy engine configured for SQLite dev/tests or TiDB/MySQL pooling + TLS."""
    connect_args = build_db_connect_args(target_url, app_settings)
    if target_url.startswith("sqlite"):
        return create_engine(target_url, connect_args=connect_args)

    return create_engine(
        target_url,
        connect_args=connect_args,
        pool_pre_ping=True,
        pool_recycle=app_settings.DB_POOL_RECYCLE,
        pool_size=app_settings.DB_POOL_SIZE,
        max_overflow=app_settings.DB_MAX_OVERFLOW,
        pool_timeout=app_settings.DB_POOL_TIMEOUT,
    )


# Database Engine Factory: Dual-Mode (SQLite for local runs / verified TLS MySQL & TiDB for production)
db_url = settings.CANONICAL_DATABASE_URL
engine = create_db_engine(db_url, settings)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

