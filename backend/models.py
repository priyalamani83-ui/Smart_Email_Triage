"""Database models and schemas for emails and action board items."""

from datetime import datetime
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
TicketStatus = Literal["Pending", "In Progress", "Waiting on Customer", "Resolved"]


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
    triaged = Column(Boolean, nullable=False, default=False)
    ticket_id = Column(String, nullable=True)
    unread = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)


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
    is_overdue = Column(Boolean, nullable=False, default=False)
    updated_at = Column(String, nullable=False, default="Just now")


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
    triaged: bool
    ticketId: str | None = Field(serialization_alias="ticketId")
    unread: bool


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


class TicketResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    emailId: str | None = Field(serialization_alias="emailId")
    title: str
    customer: str
    classification: Classification
    priority: Priority
    status: TicketStatus
    assignee: str
    slaLabel: str = Field(serialization_alias="slaLabel")
    isOverdue: bool = Field(serialization_alias="isOverdue")
    updatedAt: str = Field(serialization_alias="updatedAt")


class TicketUpdate(BaseModel):
    status: TicketStatus | None = None
    assignee: str | None = None
