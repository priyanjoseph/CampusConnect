import hashlib
import os
from pathlib import Path
from typing import List, Optional
from urllib.parse import urlparse
from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Canonical project directories to eliminate CWD ambiguity
ROOT_DIR = Path(__file__).resolve().parent.parent.parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
BACKEND_ENV_PATH = (BACKEND_DIR / ".env").resolve()
ROOT_ENV_PATH = (ROOT_DIR / ".env").resolve()

# SHA-256 hashes of known insecure/default dev keys & passwords (avoids storing raw keys in source)
_INSECURE_DEV_SECRET_HASHES = {
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "656997b594cd6273de1325656d0cfac559f2e2d8dd61b61d20a81ff6a82140cd",
    "72e46423e0013d1160b10a72777092281341a5fa6c6d11bea14613232d9423fc",
    "3354cfcf65c7b2e6840ea6f880aede239750cb1d063950c4e8fd9fbf9ec73a32",
}
_INSECURE_DEV_DB_PASS_HASH = "7ea858b7f2b36d8a9e442e533a8d62ce4b0ccf3203c708270e8d55e893f4a5d7"

class Settings(BaseSettings):
    PROJECT_NAME: str = "CampusConnect – Smart School Management ERP"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Server Host & Port
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))

    # Environment & Debug Guards
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    DEBUG: bool = False
    ENABLE_API_DOCS: Optional[bool] = None
    DEV_SEED: bool = os.getenv("DEV_SEED", "true").lower() == "true"
    
    # Security (Supplied via .env locally; production enforces strict non-default secret via validator)
    SECRET_KEY: str = os.getenv("SECRET_KEY", "")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours in dev; override to 60 in .env.production
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Cookie & Rate Limit Controls
    COOKIE_SECURE: Optional[bool] = None
    COOKIE_SAMESITE: str = os.getenv("COOKIE_SAMESITE", "lax")
    RATE_LIMIT_ENABLED: bool = os.getenv("RATE_LIMIT_ENABLED", "true").lower() == "true"
    RATE_LIMIT_LOGIN_MAX: int = int(os.getenv("RATE_LIMIT_LOGIN_MAX", "10"))
    RATE_LIMIT_WINDOW_SECONDS: int = int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", "60"))
    MAX_UPLOAD_MB: int = int(os.getenv("MAX_UPLOAD_MB", "10"))

    # OAuth Credentials (Optional / Configurable)
    GOOGLE_CLIENT_ID: str = os.getenv("GOOGLE_CLIENT_ID", "")
    GOOGLE_CLIENT_SECRET: str = os.getenv("GOOGLE_CLIENT_SECRET", "")
    FACEBOOK_APP_ID: str = os.getenv("FACEBOOK_APP_ID", "")
    FACEBOOK_APP_SECRET: str = os.getenv("FACEBOOK_APP_SECRET", "")
    
    # Database: Supplied via .env locally; defaults to SQLite when unconfigured outside production
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "sqlite:///./nuvox_school.db"
    )
    DB_SSL_ENABLED: Optional[bool] = None
    DB_SSL_VERIFY: bool = os.getenv("DB_SSL_VERIFY", "true").lower() == "true"
    DB_SSL_CA: str = os.getenv("DB_SSL_CA", "")
    DB_POOL_SIZE: int = int(os.getenv("DB_POOL_SIZE", "5"))
    DB_MAX_OVERFLOW: int = int(os.getenv("DB_MAX_OVERFLOW", "10"))
    DB_POOL_RECYCLE: int = int(os.getenv("DB_POOL_RECYCLE", "300"))
    DB_POOL_TIMEOUT: int = int(os.getenv("DB_POOL_TIMEOUT", "30"))

    # Redis Cache
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    
    # Explicit CORS origins (comma-separated string in production)
    CORS_ORIGINS: str = os.getenv("CORS_ORIGINS", "")
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:80",
        "http://127.0.0.1:80",
        "http://localhost",
        "http://127.0.0.1",
        "http://localhost:3000",
    ]

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.strip().lower() == "production"

    @property
    def docs_enabled(self) -> bool:
        if self.ENABLE_API_DOCS is not None:
            return self.ENABLE_API_DOCS
        return not self.is_production

    @property
    def effective_cookie_secure(self) -> bool:
        if self.COOKIE_SECURE is not None:
            return self.COOKIE_SECURE
        return self.is_production

    @property
    def effective_db_ssl_enabled(self) -> bool:
        if self.DB_SSL_ENABLED is not None:
            return self.DB_SSL_ENABLED
        host = (urlparse(self.DATABASE_URL).hostname or "").lower()
        return self.is_production or host.endswith("tidbcloud.com")

    @property
    def effective_cors_origins(self) -> List[str]:
        parsed = [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()] if self.CORS_ORIGINS else []
        if self.is_production:
            return [o for o in parsed if o != "*" and "localhost" not in o and "127.0.0.1" not in o]
        combined = [o for o in self.BACKEND_CORS_ORIGINS if o != "*"]
        combined.extend([o for o in parsed if o != "*"])
        return list(dict.fromkeys(combined))

    @model_validator(mode="after")
    def validate_production_security(self) -> "Settings":
        if not self.is_production:
            return self
        if self.DEBUG:
            raise ValueError("PRODUCTION SECURITY ERROR: DEBUG must be false in production.")
        sec = self.SECRET_KEY.strip()
        sec_hash = hashlib.sha256(sec.encode("utf-8")).hexdigest()
        if (
            not sec
            or len(sec) < 32
            or sec_hash in _INSECURE_DEV_SECRET_HASHES
            or "<REPLACE" in sec
        ):
            raise ValueError(
                "PRODUCTION SECURITY ERROR: A unique cryptographically random SECRET_KEY (>= 32 chars) must be set in production."
            )
        parsed_db = urlparse(self.DATABASE_URL)
        db_pwd_hash = hashlib.sha256((parsed_db.password or "").encode("utf-8")).hexdigest()
        if db_pwd_hash == _INSECURE_DEV_DB_PASS_HASH or "<REPLACE" in self.DATABASE_URL or self.DATABASE_URL.startswith("sqlite"):
            raise ValueError(
                "PRODUCTION SECURITY ERROR: Production DATABASE_URL must target MySQL with non-default credentials."
            )
        if self.DB_SSL_ENABLED is False or not self.DB_SSL_VERIFY:
            raise ValueError(
                "PRODUCTION SECURITY ERROR: Verified TLS (DB_SSL_ENABLED=true, DB_SSL_VERIFY=true) is required in production."
            )
        if not self.effective_cors_origins:
            raise ValueError(
                "PRODUCTION SECURITY ERROR: CORS_ORIGINS must specify explicit HTTPS domain(s) (no '*' or localhost) in production."
            )
        return self

    @property
    def CANONICAL_DATABASE_URL(self) -> str:
        """
        Resolves relative SQLite URLs to absolute paths anchored to ROOT_DIR.
        Ensures execution from any directory (root, backend, tools) connects to the exact same database.
        Always uses in-memory SQLite for test environments.
        """
        if self.ENVIRONMENT == "test" or os.getenv("ENVIRONMENT") == "test":
            return "sqlite:///:memory:"
        url = self.DATABASE_URL
        if url.startswith("sqlite:///./") or url.startswith("sqlite:///"):
            prefix = "sqlite:///"
            raw_path = url[len(prefix):]
            if raw_path.startswith("./"):
                raw_path = raw_path[2:]
            # If not already an absolute path (or Windows drive letter like C:/)
            if not os.path.isabs(raw_path) and not (len(raw_path) > 1 and raw_path[1] == ':'):
                canonical_path = (ROOT_DIR / raw_path).resolve().as_posix()
                return f"sqlite:///{canonical_path}"
        return url
    
    model_config = SettingsConfigDict(
        env_file=(str(BACKEND_ENV_PATH), str(ROOT_ENV_PATH)),
        case_sensitive=True,
        extra="ignore"
    )

settings = Settings()

