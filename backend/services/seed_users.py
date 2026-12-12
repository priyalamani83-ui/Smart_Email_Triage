"""Database user seeding.

Production never receives known shared credentials by default. Local
development (and the pytest suite) can opt in explicitly; production must
either create users through a future admin/user-management flow or explicitly
set TRIAGE_SEED_DEMO_USERS=true for an intentionally temporary deployment.
"""

from __future__ import annotations

import os

from sqlalchemy.orm import Session

from ..models import User
from ..routes.auth import IS_PRODUCTION, hash_password

_DEMO_USERS = (
    {
        "id": "usr-1",
        "email": "admin@triageops.io",
        "name": "Priya Lamani",
        "role": "Lead Triage Engineer",
        "avatar": "PL",
        "is_admin": True,
        "password": "triage2026",
    },
    {
        "id": "usr-2",
        "email": "demo@triageops.io",
        "name": "Devika Rao",
        "role": "Support Operations",
        "avatar": "DR",
        "is_admin": False,
        "password": "demo1234",
    },
)


def seed_development_users(db: Session, *, force: bool = False) -> None:
    """Seed the two documented local accounts when seeding is allowed.

    Seeding is allowed automatically outside production. In production it
    requires TRIAGE_SEED_DEMO_USERS=true (or force=True from tests/tooling).
    Existing accounts are never overwritten.
    """
    explicitly_enabled = os.getenv("TRIAGE_SEED_DEMO_USERS", "").strip().lower() in {
        "1",
        "true",
        "yes",
        "on",
    }
    if IS_PRODUCTION and not explicitly_enabled and not force:
        return

    changed = False
    for demo in _DEMO_USERS:
        values = {key: value for key, value in demo.items() if key != "password"}
        existing = (
            db.query(User)
            .filter((User.email == values["email"]) | (User.id == values["id"]))
            .first()
        )
        if existing:
            continue
        db.add(
            User(
                password_hash=hash_password(demo["password"]),
                token_version=1,
                **values,
            )
        )
        changed = True
    if changed:
        db.commit()
