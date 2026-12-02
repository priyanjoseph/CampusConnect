import uuid
import base64
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Union, Optional
import bcrypt
from jose import jwt, JWTError
from backend.app.core.config import settings

_EPHEMERAL_DEV_KEY = secrets.token_hex(32)

def _get_signing_key() -> Union[str, bytes]:
    raw_secret = settings.SECRET_KEY.strip() if settings.SECRET_KEY else ""
    if not raw_secret:
        if settings.is_production:
            raise RuntimeError("SECRET_KEY must be configured in production.")
        raw_secret = _EPHEMERAL_DEV_KEY
    try:
        decoded = base64.b64decode(raw_secret, validate=True)
        if len(decoded) >= 32:
            return decoded
    except Exception:
        pass
    return raw_secret

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        plain_bytes = plain_password.encode("utf-8")[:72]
        hash_bytes = hashed_password.encode("utf-8")
        return bcrypt.checkpw(plain_bytes, hash_bytes)
    except Exception:
        return False

def get_password_hash(password: str) -> str:
    plain_bytes = password.encode("utf-8")[:72]
    # Use 4 rounds during tests for speed, 12 rounds in production
    rounds = 4 if settings.ENVIRONMENT in ["test", "development"] else 12
    salt = bcrypt.gensalt(rounds=rounds)
    return bcrypt.hashpw(plain_bytes, salt).decode("utf-8")

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire, "jti": str(uuid.uuid4())})
    encoded_jwt = jwt.encode(to_encode, _get_signing_key(), algorithm=settings.ALGORITHM)
    return encoded_jwt

def create_refresh_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    payload = {
        "sub": user_id,
        "type": "refresh",
        "exp": expire,
        "jti": str(uuid.uuid4())
    }
    return jwt.encode(payload, _get_signing_key(), algorithm=settings.ALGORITHM)

def decode_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, _get_signing_key(), algorithms=[settings.ALGORITHM, "HS384", "HS512"])
        return payload
    except JWTError:
        return None
