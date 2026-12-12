"""Database models and schemas for emails and action board items."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text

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
    senderName: str
    senderEmail: str
    company: str
    subject: str
    body: str
    preview: str | None = None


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
    replyDraft: str
    send: bool = False


class EmailSnoozeRequest(BaseModel):
    minutes: int = 60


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
    assignee: str | None = None
    snoozedUntil: str | None = None
