"""Database models and schemas for emails and action board items."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal

import secrets

from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text, UniqueConstraint

from .database import Base

Classification = Literal[
    "Technical Issue",
    "Billing",
    "Security",
    "Account Access",
    "Refund / SLA",
    "Feature Request",
]
Priority = Literal["Critical", "High", "Medium", "Low"]
Sentiment = Literal["Urgent", "Negative", "Neutral", "Positive"]
TicketStatus = Literal[
    "Pending",
    "In Progress",
    "Waiting on Customer",
    "Resolved",
    "New",
    "Waiting",
]


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Email(Base):
    __tablename__ = "emails"

    id = Column(String, primary_key=True, index=True)
    sender_name = Column(String, nullable=False)
    sender_email = Column(String, nullable=False)
    company = Column(String, nullable=False)
    subject = Column(String, nullable=False)
    preview = Column(Text, nullable=False)
    body = Column(Text, nullable=False)
    received_at = Column(String, nullable=False, default="Just now")
    classification = Column(String, nullable=False, default="Technical Issue")
    priority = Column(String, nullable=False, default="Medium")
    confidence = Column(Integer, nullable=False, default=75)
    suggested_action = Column(Text, nullable=False, default="")
    ai_summary = Column(Text, nullable=False, default="")
    sentiment = Column(String, nullable=False, default="Neutral")
    reply_draft = Column(Text, nullable=False, default="")
    snoozed_until = Column(String, nullable=True)
    feedback_note = Column(Text, nullable=True)
    triaged = Column(Boolean, nullable=False, default=False)
    ticket_id = Column(String, nullable=True)
    unread = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)


class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(String, primary_key=True, index=True)
    email_id = Column(String, nullable=True)
    title = Column(String, nullable=False)
    customer = Column(String, nullable=False)
    classification = Column(String, nullable=False)
    priority = Column(String, nullable=False)
    status = Column(String, nullable=False, default="Pending")
    assignee = Column(String, nullable=False, default="Unassigned")
    sla_label = Column(String, nullable=False)
    sla_due_at = Column(String, nullable=True)
    is_overdue = Column(Boolean, nullable=False, default=False)
    snoozed_until = Column(String, nullable=True)
    updated_at = Column(String, nullable=False, default="Just now")
    created_at = Column(DateTime, nullable=False, default=utcnow)
    resolved_at = Column(DateTime, nullable=True)


def _new_session_id() -> str:
    return secrets.token_urlsafe(32)


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, index=True)
    email = Column(String, nullable=False, unique=True, index=True)
    name = Column(String, nullable=False)
    role = Column(String, nullable=False, default="Triage Analyst")
    avatar = Column(String, nullable=False, default="TO")
    is_admin = Column(Boolean, nullable=False, default=False)
    password_hash = Column(String, nullable=False)
    token_version = Column(Integer, nullable=False, default=1)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)


class RevokedToken(Base):
    """JWT identifiers (jti) revoked on logout."""

    __tablename__ = "revoked_tokens"
    __table_args__ = (UniqueConstraint("jti", name="uq_revoked_tokens_jti"),)

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    jti = Column(String, nullable=False, unique=True, index=True)
    user_id = Column(String, nullable=False, index=True)
    expires_at = Column(DateTime, nullable=False, index=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)


class WorkspaceSettings(Base):
    __tablename__ = "workspace_settings"

    id = Column(Integer, primary_key=True, index=True)
    gmail_connected = Column(Boolean, nullable=False, default=False)
    gmail_address = Column(String, nullable=False, default="")
    sla_targets_json = Column(String, nullable=False, default='{"Critical":30,"High":120,"Medium":240,"Low":480}')
    theme = Column(String, nullable=False, default="system")


class EmailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    senderName: str = Field(serialization_alias="senderName")
    senderEmail: str = Field(serialization_alias="senderEmail")
    company: str
    subject: str
    preview: str
    body: str
    receivedAt: str = Field(serialization_alias="receivedAt")
    classification: Classification
    priority: Priority
    confidence: int
    suggestedAction: str = Field(serialization_alias="suggestedAction")
    aiSummary: str = Field(serialization_alias="aiSummary")
    sentiment: Sentiment
    replyDraft: str = Field(serialization_alias="replyDraft")
    snoozedUntil: str | None = Field(default=None, serialization_alias="snoozedUntil")
    feedbackNote: str | None = Field(default=None, serialization_alias="feedbackNote")
    triaged: bool
    ticketId: str | None = Field(serialization_alias="ticketId")
    unread: bool
    createdAt: str = Field(serialization_alias="createdAt")


class EmailCreate(BaseModel):
    senderName: str = Field(min_length=1, max_length=200)
    senderEmail: str = Field(min_length=3, max_length=254)
    company: str = Field(min_length=1, max_length=200)
    subject: str = Field(min_length=1, max_length=500)
    body: str = Field(min_length=1, max_length=100_000)
    preview: str | None = Field(default=None, max_length=1000)

    @field_validator("senderEmail", mode="after")
    @classmethod
    def validate_sender_email(cls, value: str) -> str:
        cleaned = value.strip()
        if "@" not in cleaned or any(ch.isspace() for ch in cleaned):
            raise ValueError("senderEmail must be a valid email address")
        return cleaned

    @field_validator(
        "senderName", "company", "subject", "body", mode="before"
    )
    @classmethod
    def strip_required_text(cls, value: object) -> object:
        # Runs before length checks so whitespace-only input is rejected
        # by min_length instead of passing as a non-empty string.
        if isinstance(value, str):
            return value.strip()
        return value


class EmailUpdate(BaseModel):
    classification: Classification | None = None
    priority: Priority | None = None
    unread: bool | None = None
    replyDraft: str | None = None
    snoozedUntil: str | None = None
    triaged: bool | None = None


class EmailFeedback(BaseModel):
    expectedClassification: Classification | None = None
    expectedPriority: Priority | None = None
    reason: str = ""
    applyCorrection: bool = True


class EmailReplyRequest(BaseModel):
    replyDraft: str = Field(min_length=1, max_length=100_000)
    send: bool = False


class EmailSnoozeRequest(BaseModel):
    minutes: int = Field(default=60, ge=1, le=43_200)


class TicketResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    emailId: str | None = Field(serialization_alias="emailId")
    title: str
    customer: str
    classification: Classification
    priority: Priority
    status: str
    assignee: str
    slaLabel: str = Field(serialization_alias="slaLabel")
    slaDueAt: str | None = Field(default=None, serialization_alias="slaDueAt")
    isOverdue: bool = Field(serialization_alias="isOverdue")
    snoozedUntil: str | None = Field(default=None, serialization_alias="snoozedUntil")
    updatedAt: str = Field(serialization_alias="updatedAt")
    createdAt: str = Field(serialization_alias="createdAt")
    resolvedAt: str | None = Field(default=None, serialization_alias="resolvedAt")


class TicketUpdate(BaseModel):
    status: TicketStatus | None = None
    assignee: str | None = Field(default=None, max_length=200)
    snoozedUntil: str | None = Field(default=None, max_length=64)
