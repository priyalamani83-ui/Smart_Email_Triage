"""Workspace settings routes (Gmail sync, SLA targets, theme)."""

from __future__ import annotations

import json
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..database import get_db
from ..events import broadcaster
from ..models import WorkspaceSettings
from .auth import get_current_user

router = APIRouter(
    prefix="/api/settings",
    tags=["settings"],
    dependencies=[Depends(get_current_user)],
)

DEFAULT_SLA_TARGETS = {
    "Critical": 30,
    "High": 120,
    "Medium": 240,
    "Low": 480,
}


class SlaTargets(BaseModel):
    Critical: int = Field(default=30, ge=1, le=10_080)
    High: int = Field(default=120, ge=1, le=10_080)
    Medium: int = Field(default=240, ge=1, le=10_080)
    Low: int = Field(default=480, ge=1, le=10_080)


class SettingsUpdate(BaseModel):
    gmailConnected: bool | None = None
    gmailAddress: str | None = None
    slaTargets: SlaTargets | None = None
    theme: str | None = None


def _get_or_create_settings(db: Session) -> WorkspaceSettings:
    record = db.query(WorkspaceSettings).filter(WorkspaceSettings.id == 1).first()
    if not record:
        record = WorkspaceSettings(
            id=1,
            gmail_connected=False,
            gmail_address="",
            sla_targets_json=json.dumps(DEFAULT_SLA_TARGETS),
            theme="system",
        )
        db.add(record)
        db.commit()
        db.refresh(record)
    return record


def serialize_settings(record: WorkspaceSettings) -> dict:
    try:
        sla_targets = json.loads(record.sla_targets_json)
    except (TypeError, json.JSONDecodeError):
        sla_targets = DEFAULT_SLA_TARGETS
    return {
        "gmailConnected": record.gmail_connected,
        "gmailAddress": record.gmail_address,
        "slaTargets": sla_targets,
        "theme": record.theme,
    }


@router.get("")
def get_settings(db: Session = Depends(get_db)):
    record = _get_or_create_settings(db)
    return serialize_settings(record)


@router.put("")
def update_settings(payload: SettingsUpdate, db: Session = Depends(get_db)):
    record = _get_or_create_settings(db)
    if payload.gmailConnected is not None:
        record.gmail_connected = payload.gmailConnected
    if payload.gmailAddress is not None:
        record.gmail_address = payload.gmailAddress.strip()
    if payload.slaTargets is not None:
        record.sla_targets_json = json.dumps(payload.slaTargets.model_dump())
    if payload.theme is not None:
        record.theme = payload.theme

    db.commit()
    db.refresh(record)
    serialized = serialize_settings(record)
    broadcaster.publish("settings_updated", serialized)
    return serialized
