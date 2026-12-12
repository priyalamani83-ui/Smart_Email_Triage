"""JWT authentication routes using stdlib HMAC-SHA256 tokens."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import time
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel

router = APIRouter(prefix="/api/auth", tags=["auth"])

JWT_SECRET = os.getenv("TRIAGE_JWT_SECRET", "smart-email-triage-dev-secret-2026")
JWT_TTL_SECONDS = 60 * 60 * 24 * 7

DEMO_USERS = {
    "admin@triageops.io": {
        "id": "usr-1",
        "name": "Priya Lamani",
        "email": "admin@triageops.io",
        "role": "Lead Triage Engineer",
        "avatar": "PL",
    },
    "demo@triageops.io": {
        "id": "usr-2",
        "name": "Devika Rao",
        "email": "demo@triageops.io",
        "role": "Support Operations",
        "avatar": "DR",
    },
}

VALID_PASSWORDS = {"triage2026", "demo1234", "admin123"}


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def create_jwt(payload: dict[str, Any]) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    now = int(time.time())
    claims = {**payload, "iat": now, "exp": now + JWT_TTL_SECONDS}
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

    claims = json.loads(_b64url_decode(claims_b64))
    if claims.get("exp", 0) < int(time.time()):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired"
        )
    return claims


def get_current_user(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing bearer token",
        )
    token = authorization.removeprefix("Bearer ").strip()
    claims = decode_jwt(token)
    return {
        "id": claims.get("sub", "usr-1"),
        "name": claims.get("name", "Triage Operator"),
        "email": claims.get("email", "admin@triageops.io"),
        "role": claims.get("role", "Operator"),
        "avatar": claims.get("avatar", "TO"),
    }


class LoginRequest(BaseModel):
    email: str
    password: str


@router.post("/login")
def login(payload: LoginRequest):
    email = payload.email.strip().lower()
    if not email or "@" not in email or payload.password not in VALID_PASSWORDS:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password. Try admin@triageops.io / triage2026.",
        )

    user = DEMO_USERS.get(
        email,
        {
            "id": f"usr-{abs(hash(email)) % 1000}",
            "name": email.split("@")[0].replace(".", " ").title(),
            "email": email,
            "role": "Triage Analyst",
            "avatar": email[:2].upper(),
        },
    )
    token = create_jwt(
        {
            "sub": user["id"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"],
            "avatar": user["avatar"],
        }
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user,
    }


@router.get("/me")
def me(user: dict[str, Any] = Depends(get_current_user)):
    return {"user": user}
