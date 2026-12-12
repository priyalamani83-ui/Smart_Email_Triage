"""JWT authentication routes (HS256 tokens + PBKDF2-SHA256 password hashing)."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import logging
import os
import time
from collections import deque
from datetime import datetime, timezone
from threading import Lock
from typing import Any

from fastapi import (
    APIRouter,
    Cookie,
    Depends,
    Header,
    HTTPException,
    Request,
    Response,
    status,
)
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import RevokedToken, User

try:  # Optional convenience for local development; real hosts inject env vars.
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:  # pragma: no cover
    pass

logger = logging.getLogger("triage.auth")

router = APIRouter(prefix="/api/auth", tags=["auth"])

ENVIRONMENT = os.getenv("ENVIRONMENT", "development").strip().lower()
IS_PRODUCTION = ENVIRONMENT in {"production", "prod"} or bool(
    os.getenv("RENDER") or os.getenv("RAILWAY_ENVIRONMENT") or os.getenv("FLY_APP_NAME")
)

_DEV_JWT_SECRET = "smart-email-triage-dev-secret-2026"
JWT_SECRET = os.getenv("TRIAGE_JWT_SECRET", "").strip()
if IS_PRODUCTION and (len(JWT_SECRET) < 32 or JWT_SECRET == _DEV_JWT_SECRET):
    raise RuntimeError(
        "TRIAGE_JWT_SECRET must be set to a random secret of at least "
        "32 characters in production."
    )
if not JWT_SECRET:
    JWT_SECRET = _DEV_JWT_SECRET
    logger.warning(
        "TRIAGE_JWT_SECRET is not set; using the insecure development "
        "fallback secret. Set TRIAGE_JWT_SECRET before deploying."
    )

JWT_TTL_SECONDS = 60 * 60 * 24 * 7
AUTH_COOKIE_NAME = "triage_token"

# "lax" (default) works same-site and via the Vite proxy. Set
# TRIAGE_COOKIE_SAMESITE=none when the frontend/API are on different sites
# (split-domain deploy); browsers then require Secure, enforced below.
COOKIE_SAMESITE = os.getenv("TRIAGE_COOKIE_SAMESITE", "lax").strip().lower() or "lax"
COOKIE_SECURE = IS_PRODUCTION or COOKIE_SAMESITE == "none"

# Users are stored in the database (see backend.models.User). Passwords are
# only ever stored as PBKDF2-SHA256 hashes. Local development seeding is
# performed by backend.services.seed_users.seed_development_users(), and is
# disabled in production unless TRIAGE_SEED_DEMO_USERS=true is explicitly set.


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    derived = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, 600_000
    )
    salt_b64 = _b64url_encode(salt)
    derived_b64 = _b64url_encode(derived)
    return f"pbkdf2_sha256$600000${salt_b64}${derived_b64}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algorithm, iterations, salt_b64, derived_b64 = stored_hash.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        salt = _b64url_decode(salt_b64)
        expected = _b64url_decode(derived_b64)
        candidate = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), salt, int(iterations)
        )
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(candidate, expected)


# Verified against when the account does not exist, so unknown emails take
# roughly the same time as wrong passwords (blunts user-enumeration timing).
_DUMMY_PASSWORD_HASH = hash_password("dummy-password-for-timing-parity")

# ---------------------------------------------------------------------------
# In-memory login rate limiting (per email + client IP). Single-process by
# design; swap for Redis/shared storage when running multiple workers.
# ---------------------------------------------------------------------------
_LOGIN_WINDOW_SECONDS = 15 * 60
_LOGIN_MAX_FAILURES = 5
_login_failures: dict[str, deque[float]] = {}
_login_lock = Lock()


def _rate_limit_key(email: str, client_ip: str) -> str:
    return f"{email}|{client_ip}"


def _check_login_rate_limit(key: str) -> None:
    now = time.time()
    with _login_lock:
        attempts = _login_failures.get(key)
        if not attempts:
            return
        while attempts and now - attempts[0] > _LOGIN_WINDOW_SECONDS:
            attempts.popleft()
        if len(attempts) >= _LOGIN_MAX_FAILURES:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many failed sign-in attempts. Try again later.",
                headers={"Retry-After": str(_LOGIN_WINDOW_SECONDS)},
            )


def _record_login_failure(key: str) -> None:
    now = time.time()
    with _login_lock:
        attempts = _login_failures.setdefault(key, deque())
        while attempts and now - attempts[0] > _LOGIN_WINDOW_SECONDS:
            attempts.popleft()
        attempts.append(now)


def _clear_login_failures(key: str) -> None:
    with _login_lock:
        _login_failures.pop(key, None)


def reset_login_rate_limits() -> None:
    """Clear all recorded login failures (used by the test suite so the
    in-memory limiter cannot leak state between tests)."""
    with _login_lock:
        _login_failures.clear()


def _public_user(user: User) -> dict[str, Any]:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "avatar": user.avatar,
        "isAdmin": bool(user.is_admin),
    }


def create_jwt(payload: dict[str, Any]) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    now = int(time.time())
    claims = {
        **payload,
        "jti": payload.get("jti") or os.urandom(16).hex(),
        "iat": now,
        "exp": now + JWT_TTL_SECONDS,
    }
    header_b64 = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    claims_b64 = _b64url_encode(json.dumps(claims, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_b64}.{claims_b64}".encode("ascii")
    sig = hmac.new(JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{header_b64}.{claims_b64}.{_b64url_encode(sig)}"


def decode_jwt(token: str) -> dict[str, Any]:
    try:
        header_b64, claims_b64, sig_b64 = token.split(".")
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Malformed token"
        ) from exc

    signing_input = f"{header_b64}.{claims_b64}".encode("ascii")
    expected_sig = hmac.new(
        JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256
    ).digest()
    if not hmac.compare_digest(_b64url_encode(expected_sig), sig_b64):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token signature"
        )

    try:
        claims = json.loads(_b64url_decode(claims_b64))
    except (ValueError, UnicodeDecodeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Malformed token"
        ) from exc
    if claims.get("exp", 0) < int(time.time()):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired"
        )
    return claims


def _extract_token(
    authorization: str | None,
    triage_token: str | None,
) -> str:
    token = triage_token or ""
    if authorization and authorization.startswith("Bearer "):
        token = authorization.removeprefix("Bearer ").strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing bearer token",
        )
    return token


def _get_active_user(db: Session, claims: dict[str, Any]) -> User:
    user_id = claims.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
        )

    jti = claims.get("jti")
    if jti:
        revoked = (
            db.query(RevokedToken.id)
            .filter(RevokedToken.jti == jti)
            .first()
        )
        if revoked:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token has been revoked",
            )

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User no longer exists",
        )
    if int(claims.get("tv", 1)) != int(user.token_version):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has been revoked",
        )
    return user


def get_current_user(
    authorization: str | None = Header(default=None),
    triage_token: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Resolve the caller from an ``Authorization: Bearer`` header or the
    httpOnly ``triage_token`` cookie (the cookie is what EventSource uses,
    since it cannot set custom headers). The database user record is the
    source of truth, so deleted/disabled accounts and revoked token
    versions stop working immediately despite an otherwise-valid JWT."""
    token = _extract_token(authorization, triage_token)
    user = _get_active_user(db, decode_jwt(token))
    return _public_user(user)


def get_current_admin_user(
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    if not user.get("isAdmin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required",
        )
    return user


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)


@router.post("/login")
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    email = payload.email.strip().lower()
    client_ip = request.client.host if request.client else "unknown"
    rate_key = _rate_limit_key(email, client_ip)
    _check_login_rate_limit(rate_key)

    user = db.query(User).filter(User.email == email).first()
    stored_hash = user.password_hash if user else _DUMMY_PASSWORD_HASH
    password_ok = verify_password(payload.password, stored_hash)
    if user is None or not password_ok:
        _record_login_failure(rate_key)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    _clear_login_failures(rate_key)
    token = create_jwt(
        {
            "sub": user.id,
            "email": user.email,
            "name": user.name,
            "role": user.role,
            "avatar": user.avatar,
            "is_admin": bool(user.is_admin),
            "tv": int(user.token_version),
        }
    )
    response.set_cookie(
        key=AUTH_COOKIE_NAME,
        value=token,
        max_age=JWT_TTL_SECONDS,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite=COOKIE_SAMESITE,
        path="/",
    )
    # Deliberately do not return the JWT in the JSON body anymore: the
    # httpOnly cookie is the browser session, and copying the token into
    # JavaScript-readable storage would defeat that protection.
    return {"user": _public_user(user)}


@router.post("/logout")
def logout(
    response: Response,
    authorization: str | None = Header(default=None),
    triage_token: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
):
    try:
        claims = decode_jwt(_extract_token(authorization, triage_token))
        user = _get_active_user(db, claims)
        jti = claims.get("jti")
        if jti:
            expires_at = claims.get("exp")
            db.add(
                RevokedToken(
                    jti=jti,
                    user_id=user.id,
                    expires_at=(
                        # Stored naive-UTC to match the rest of the schema.
                        datetime.fromtimestamp(expires_at, tz=timezone.utc).replace(tzinfo=None)
                        if expires_at
                        else user.created_at
                    ),
                )
            )
            db.commit()
    except HTTPException:
        # Logout must remain idempotent even with an expired/missing token;
        # the cookie below is cleared regardless.
        db.rollback()
    response.delete_cookie(
        AUTH_COOKIE_NAME,
        path="/",
        secure=COOKIE_SECURE,
        samesite=COOKIE_SAMESITE,
    )
    return {"status": "ok"}


@router.get("/me")
def me(user: dict[str, Any] = Depends(get_current_user)):
    return {"user": user}
