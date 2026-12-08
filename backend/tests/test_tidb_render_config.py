import asyncio
import os
import ssl
from unittest.mock import MagicMock, patch

import certifi
import pytest
from sqlalchemy import text
from sqlalchemy.pool import QueuePool

from backend.app.core.config import Settings
from backend.app.core.database import build_db_connect_args, create_db_engine
from backend.app.main import app, lifespan, should_bootstrap_database


VALID_PROD_SECRET = "UnitTest_Only_Strong_Random_Secret_Key_Min_48_Chars_OK!"
DUMMY_TIDB_URL = (
    "mysql+pymysql://3hCreWgX4CUz8GX.cc_app:UnitTestPlaceholderPass99"
    "@gateway01.ap-southeast-1.prod.aws.tidbcloud.com:4000/campusconnect?charset=utf8mb4"
)
DUMMY_LOCAL_MYSQL_URL = "mysql+pymysql://localuser:UnitTestPlaceholderPass99@127.0.0.1:3307/campusconnect"


def _make_prod_settings(**overrides) -> Settings:
    base = dict(
        _env_file=None,
        ENVIRONMENT="production",
        DEBUG=False,
        DEV_SEED=False,
        SECRET_KEY=VALID_PROD_SECRET,
        DATABASE_URL=DUMMY_TIDB_URL,
        CORS_ORIGINS="https://campusconnect.example.edu",
        DB_SSL_ENABLED=None,
        DB_SSL_VERIFY=True,
        DB_SSL_CA="",
    )
    base.update(overrides)
    return Settings(**base)


def test_sqlite_engine_compatibility():
    args = build_db_connect_args("sqlite:///./unit_test.db", _make_prod_settings(ENVIRONMENT="development"))
    assert args == {"check_same_thread": False}

    sqlite_engine = create_db_engine("sqlite:///:memory:", _make_prod_settings(ENVIRONMENT="test"))
    with sqlite_engine.connect() as conn:
        assert conn.execute(text("SELECT 1")).scalar() == 1
    sqlite_engine.dispose()


def test_tidb_verified_tls_configuration():
    prod_settings = _make_prod_settings()
    assert prod_settings.effective_db_ssl_enabled is True

    connect_args = build_db_connect_args(DUMMY_TIDB_URL, prod_settings)
    assert "ssl" in connect_args
    ctx = connect_args["ssl"]
    assert isinstance(ctx, ssl.SSLContext)
    assert ctx.verify_mode == ssl.CERT_REQUIRED
    assert ctx.check_hostname is True
    assert ctx.minimum_version == ssl.TLSVersion.TLSv1_2

    # TiDB Cloud host auto-enables verified TLS even in development
    dev_tidb = Settings(
        _env_file=None,
        ENVIRONMENT="development",
        DATABASE_URL=DUMMY_TIDB_URL,
        DB_SSL_ENABLED=None,
        DB_SSL_VERIFY=True,
    )
    assert dev_tidb.effective_db_ssl_enabled is True
    assert isinstance(build_db_connect_args(DUMMY_TIDB_URL, dev_tidb)["ssl"], ssl.SSLContext)

    # Explicit certifi path via DB_SSL_CA succeeds
    custom_ca_settings = _make_prod_settings(DB_SSL_CA=certifi.where())
    custom_args = build_db_connect_args(DUMMY_TIDB_URL, custom_ca_settings)
    assert custom_args["ssl"].verify_mode == ssl.CERT_REQUIRED

    # Non-TiDB local MySQL in development keeps SSL optional unless configured
    dev_local = Settings(
        _env_file=None,
        ENVIRONMENT="development",
        DATABASE_URL=DUMMY_LOCAL_MYSQL_URL,
        DB_SSL_ENABLED=None,
    )
    assert dev_local.effective_db_ssl_enabled is False
    assert build_db_connect_args(DUMMY_LOCAL_MYSQL_URL, dev_local) == {}


def test_missing_ca_bundle_fails_without_leaking_credentials():
    bad_ca = _make_prod_settings(DB_SSL_CA="C:/nonexistent/missing-ca-bundle.pem")
    with pytest.raises(ValueError) as exc_info:
        build_db_connect_args(DUMMY_TIDB_URL, bad_ca)
    msg = str(exc_info.value)
    assert "UnitTestPlaceholderPass99" not in msg
    assert "mysql+pymysql://" not in msg


def test_tidb_connection_pooling_configuration():
    default_settings = _make_prod_settings()
    tidb_engine = create_db_engine(DUMMY_TIDB_URL, default_settings)
    try:
        assert isinstance(tidb_engine.pool, QueuePool)
        assert tidb_engine.pool._pre_ping is True
        assert tidb_engine.pool.size() == 5
        assert tidb_engine.pool._max_overflow == 10
        assert tidb_engine.pool._recycle == 300
        assert tidb_engine.pool._timeout == 30
    finally:
        tidb_engine.dispose()

    custom_settings = _make_prod_settings(
        DB_POOL_SIZE=8,
        DB_MAX_OVERFLOW=12,
        DB_POOL_RECYCLE=240,
        DB_POOL_TIMEOUT=15,
    )
    custom_engine = create_db_engine(DUMMY_TIDB_URL, custom_settings)
    try:
        assert custom_engine.pool.size() == 8
        assert custom_engine.pool._max_overflow == 12
        assert custom_engine.pool._recycle == 240
        assert custom_engine.pool._timeout == 15
    finally:
        custom_engine.dispose()


def test_production_environment_validation_rules():
    valid = _make_prod_settings()
    assert valid.is_production is True
    assert valid.effective_cors_origins == ["https://campusconnect.example.edu"]

    with pytest.raises(ValueError, match="Verified TLS"):
        _make_prod_settings(DB_SSL_ENABLED=False)

    with pytest.raises(ValueError, match="Verified TLS"):
        _make_prod_settings(DB_SSL_VERIFY=False)

    with pytest.raises(ValueError, match="DATABASE_URL"):
        _make_prod_settings(DATABASE_URL="sqlite:///./nuvox_school.db")

    with pytest.raises(ValueError, match="CORS_ORIGINS"):
        _make_prod_settings(CORS_ORIGINS="http://localhost:5173")

    with pytest.raises(ValueError, match="SECRET_KEY"):
        _make_prod_settings(SECRET_KEY="short")


def test_should_bootstrap_database_matrix():
    assert should_bootstrap_database(_make_prod_settings(ENVIRONMENT="production", DEV_SEED=False)) is False
    assert should_bootstrap_database(_make_prod_settings(ENVIRONMENT="production", DEV_SEED=True)) is False
    assert should_bootstrap_database(Settings(_env_file=None, ENVIRONMENT="development", DEV_SEED=False)) is False
    assert should_bootstrap_database(Settings(_env_file=None, ENVIRONMENT="development", DEV_SEED=True)) is True
    assert should_bootstrap_database(Settings(_env_file=None, ENVIRONMENT="test", DEV_SEED=True)) is False


def _run_lifespan_with_settings(mock_settings: Settings):
    mock_session = MagicMock()
    with (
        patch("backend.app.main.settings", mock_settings),
        patch("backend.app.main.Base.metadata.create_all") as mock_create_all,
        patch("backend.app.main.seed_database") as mock_seed_db,
        patch("backend.app.main.seed_erp_database") as mock_seed_erp,
        patch("backend.app.main.SessionLocal", return_value=mock_session) as mock_session_cls,
    ):
        async def _exercise():
            async with lifespan(app):
                pass

        asyncio.run(_exercise())
        return mock_create_all, mock_seed_db, mock_seed_erp, mock_session_cls, mock_session


def test_production_startup_runs_no_ddl_or_seeding():
    # Even if DEV_SEED were mistakenly True in production, DDL and seeding stay disabled
    for dev_seed_val in (False, True):
        prod_settings = _make_prod_settings(DEV_SEED=dev_seed_val)
        mock_create_all, mock_seed_db, mock_seed_erp, mock_session_cls, _ = _run_lifespan_with_settings(prod_settings)
        mock_create_all.assert_not_called()
        mock_seed_db.assert_not_called()
        mock_seed_erp.assert_not_called()
        mock_session_cls.assert_not_called()


def test_development_respects_dev_seed_flag():
    dev_no_seed = Settings(_env_file=None, ENVIRONMENT="development", DEV_SEED=False)
    mock_create_all, mock_seed_db, mock_seed_erp, mock_session_cls, _ = _run_lifespan_with_settings(dev_no_seed)
    mock_create_all.assert_not_called()
    mock_seed_db.assert_not_called()
    mock_seed_erp.assert_not_called()
    mock_session_cls.assert_not_called()

    dev_with_seed = Settings(_env_file=None, ENVIRONMENT="development", DEV_SEED=True)
    mock_create_all, mock_seed_db, mock_seed_erp, mock_session_cls, mock_session = _run_lifespan_with_settings(dev_with_seed)
    mock_create_all.assert_called_once()
    mock_seed_db.assert_called_once_with(mock_session)
    mock_seed_erp.assert_called_once_with(mock_session)
    mock_session.close.assert_called_once()


def test_render_compatibility_metadata(client):
    assert app is not None
    assert "/api/v1/health" in app.openapi()["paths"]
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["database"] == "CONNECTED"
    assert Settings(_env_file=None).HOST == "0.0.0.0"
