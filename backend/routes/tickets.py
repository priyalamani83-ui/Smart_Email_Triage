from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..events import broadcaster
from ..models import Email, Ticket, TicketUpdate, WorkspaceSettings
from .auth import get_current_user

router = APIRouter(
    prefix="/api/tickets",
    tags=["tickets"],
    dependencies=[Depends(get_current_user)],
)

STATUS_ALIASES = {
    "New": "Pending",
    "Waiting": "Waiting on Customer",
}


def _sla_minutes_for_priority(db: Session, priority: str) -> int:
    defaults = {"Critical": 30, "High": 120, "Medium": 240, "Low": 480}
    settings = db.query(WorkspaceSettings).filter(WorkspaceSettings.id == 1).first()
    if settings:
        try:
            parsed = json.loads(settings.sla_targets_json)
            if priority in parsed:
                return int(parsed[priority])
        except (TypeError, ValueError, json.JSONDecodeError):
            pass
    return defaults.get(priority, 240)


def serialize_ticket(ticket: Ticket) -> dict:
    created_iso = (
        ticket.created_at.replace(tzinfo=timezone.utc).isoformat()
        if ticket.created_at
        else datetime.now(timezone.utc).isoformat()
    )
    resolved_iso = (
        ticket.resolved_at.replace(tzinfo=timezone.utc).isoformat()
        if ticket.resolved_at
        else None
    )
    sla_due_at = ticket.sla_due_at
    if not sla_due_at and ticket.status != "Resolved":
        offset = -20 if ticket.is_overdue else 45
        sla_due_at = (datetime.now(timezone.utc) + timedelta(minutes=offset)).isoformat()

    return {
        "id": ticket.id,
        "emailId": ticket.email_id,
        "title": ticket.title,
        "customer": ticket.customer,
        "classification": ticket.classification,
        "priority": ticket.priority,
        "status": ticket.status,
        "assignee": ticket.assignee,
        "slaLabel": ticket.sla_label,
        "slaDueAt": sla_due_at,
        "isOverdue": ticket.is_overdue,
        "snoozedUntil": ticket.snoozed_until,
        "updatedAt": ticket.updated_at,
        "createdAt": created_iso,
        "resolvedAt": resolved_iso,
    }


def _next_ticket_id(db: Session) -> str:
    """Next TKT-<n> id from the maximum existing suffix (never reused,
    even after deletions — unlike the old count-based scheme)."""
    rows = (
        db.query(Ticket.id)
        .filter(Ticket.id.like("TKT-%"))
        .all()
    )
    max_suffix = 2042
    for (ticket_id,) in rows:
        try:
            suffix = int(str(ticket_id).rsplit("-", 1)[1])
        except (IndexError, ValueError):
            continue
        max_suffix = max(max_suffix, suffix)
    return f"TKT-{max_suffix + 1}"


@router.get("")
def list_tickets(
    db: Session = Depends(get_db),
    limit: int | None = Query(default=None, ge=1, le=1000),
    offset: int = Query(default=0, ge=0),
):
    query = db.query(Ticket).order_by(Ticket.id.desc())
    if limit is not None:
        query = query.offset(offset).limit(limit)
    elif offset:
        query = query.offset(offset)
    tickets = query.all()
    return [serialize_ticket(ticket) for ticket in tickets]


@router.post("/from-email/{email_id}")
def create_ticket_from_email(email_id: str, db: Session = Depends(get_db)):
    email = db.query(Email).filter(Email.id == email_id).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")
    if email.ticket_id:
        ticket = db.query(Ticket).filter(Ticket.id == email.ticket_id).first()
        if ticket:
            return serialize_ticket(ticket)

    sla_minutes = _sla_minutes_for_priority(db, email.priority)
    sla_due = datetime.now(timezone.utc) + timedelta(minutes=sla_minutes)
    sla_label = (
        f"Due in {sla_minutes}m"
        if sla_minutes < 60
        else f"Due in {max(1, sla_minutes // 60)}h"
    )

    ticket = Ticket(
        id=_next_ticket_id(db),
        email_id=email.id,
        title=email.subject,
        customer=email.company,
        classification=email.classification,
        priority=email.priority,
        status="Pending",
        assignee="Unassigned",
        sla_label=sla_label,
        sla_due_at=sla_due.isoformat(),
        is_overdue=False,
        updated_at="Just now",
    )
    email.triaged = True
    email.ticket_id = ticket.id
    email.unread = False
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    data = serialize_ticket(ticket)
    broadcaster.publish("ticket_created", data)
    return data


@router.patch("/{ticket_id}")
def update_ticket(
    ticket_id: str, payload: TicketUpdate, db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    if payload.status is not None:
        normalized_status = STATUS_ALIASES.get(payload.status, payload.status)
        ticket.status = normalized_status
        if normalized_status == "Resolved":
            ticket.is_overdue = False
            ticket.sla_label = "Completed"
            ticket.resolved_at = datetime.now(timezone.utc).replace(tzinfo=None)
        else:
            ticket.resolved_at = None
    if payload.assignee is not None:
        ticket.assignee = payload.assignee
    if payload.snoozedUntil is not None:
        ticket.snoozed_until = payload.snoozedUntil
    ticket.updated_at = "Just now"

    db.commit()
    db.refresh(ticket)
    data = serialize_ticket(ticket)
    broadcaster.publish("ticket_updated", data)
    return data
