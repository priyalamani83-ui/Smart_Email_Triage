from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..events import broadcaster
from .auth import get_current_user
from ..models import (
    Email,
    EmailCreate,
    EmailFeedback,
    EmailReplyRequest,
    EmailSnoozeRequest,
    EmailUpdate,
)
from ..services import analyze_email

router = APIRouter(
    prefix="/api/emails", tags=["emails"], dependencies=[Depends(get_current_user)]
)


def serialize_email(email: Email) -> dict:
    created_iso = (
        email.created_at.replace(tzinfo=timezone.utc).isoformat()
        if email.created_at
        else datetime.now(timezone.utc).isoformat()
    )
    summary = email.ai_summary or (
        f"{email.company} reported a {email.priority.lower()}-priority "
        f"{email.classification.lower()} issue: {email.subject}."
    )
    sentiment = email.sentiment or (
        "Urgent" if email.priority == "Critical" else "Neutral"
    )
    reply_draft = email.reply_draft or (
        f"Hi {email.sender_name.split()[0]},\n\n"
        f"Thanks for contacting us regarding \"{email.subject}\". "
        f"Our team is reviewing this ({email.classification} / {email.priority}) "
        f"and will update you shortly.\n\nBest regards,\nSupport Operations"
    )
    return {
        "id": email.id,
        "senderName": email.sender_name,
        "senderEmail": email.sender_email,
        "company": email.company,
        "subject": email.subject,
        "preview": email.preview,
        "body": email.body,
        "receivedAt": email.received_at,
        "classification": email.classification,
        "priority": email.priority,
        "confidence": email.confidence,
        "suggestedAction": email.suggested_action,
        "aiSummary": summary,
        "sentiment": sentiment,
        "replyDraft": reply_draft,
        "snoozedUntil": email.snoozed_until,
        "feedbackNote": email.feedback_note,
        "triaged": email.triaged,
        "ticketId": email.ticket_id,
        "unread": email.unread,
        "createdAt": created_iso,
    }


def _next_email_id(db: Session) -> str:
    """Next EML-<n> id from the maximum existing suffix (never reused,
    even after deletions — unlike the old count-based scheme)."""
    rows = (
        db.query(Email.id)
        .filter(Email.id.like("EML-%"))
        .all()
    )
    max_suffix = 108
    for (email_id,) in rows:
        try:
            suffix = int(str(email_id).rsplit("-", 1)[1])
        except (IndexError, ValueError):
            continue
        max_suffix = max(max_suffix, suffix)
    return f"EML-{max_suffix + 1}"


@router.get("")
def list_emails(
    db: Session = Depends(get_db),
    limit: int | None = Query(default=None, ge=1, le=1000),
    offset: int = Query(default=0, ge=0),
):
    query = db.query(Email).order_by(Email.created_at.desc())
    if limit is not None:
        query = query.offset(offset).limit(limit)
    elif offset:
        query = query.offset(offset)
    emails = query.all()
    return [serialize_email(email) for email in emails]


@router.post("")
def create_email(payload: EmailCreate, db: Session = Depends(get_db)):
    analysis = analyze_email(
        payload.subject, payload.body, payload.senderName, payload.company
    )
    email = Email(
        id=_next_email_id(db),
        sender_name=payload.senderName,
        sender_email=payload.senderEmail,
        company=payload.company,
        subject=payload.subject,
        preview=payload.preview or payload.body[:180],
        body=payload.body,
        received_at="Just now",
        classification=str(analysis["classification"]),
        priority=str(analysis["priority"]),
        confidence=int(analysis["confidence"]),
        suggested_action=str(analysis["suggested_action"]),
        ai_summary=str(analysis["ai_summary"]),
        sentiment=str(analysis["sentiment"]),
        reply_draft=str(analysis["reply_draft"]),
        triaged=False,
        ticket_id=None,
        unread=True,
    )
    db.add(email)
    db.commit()
    db.refresh(email)
    data = serialize_email(email)
    broadcaster.publish("email_created", data)
    return data


@router.patch("/{email_id}")
def update_email(email_id: str, payload: EmailUpdate, db: Session = Depends(get_db)):
    email = db.query(Email).filter(Email.id == email_id).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")

    if payload.classification is not None:
        email.classification = payload.classification
    if payload.priority is not None:
        email.priority = payload.priority
    if payload.unread is not None:
        email.unread = payload.unread
    if payload.replyDraft is not None:
        email.reply_draft = payload.replyDraft
    if payload.snoozedUntil is not None:
        email.snoozed_until = payload.snoozedUntil
    if payload.triaged is not None:
        email.triaged = payload.triaged

    db.commit()
    db.refresh(email)
    data = serialize_email(email)
    broadcaster.publish("email_updated", data)
    return data


@router.post("/{email_id}/retriage")
def retriage_email(email_id: str, db: Session = Depends(get_db)):
    email = db.query(Email).filter(Email.id == email_id).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")

    analysis = analyze_email(
        email.subject, email.body, email.sender_name, email.company
    )
    email.classification = str(analysis["classification"])
    email.priority = str(analysis["priority"])
    email.confidence = int(analysis["confidence"])
    email.suggested_action = str(analysis["suggested_action"])
    email.ai_summary = str(analysis["ai_summary"])
    email.sentiment = str(analysis["sentiment"])
    email.reply_draft = str(analysis["reply_draft"])

    db.commit()
    db.refresh(email)
    data = serialize_email(email)
    broadcaster.publish("email_updated", data)
    return data


@router.post("/{email_id}/feedback")
def submit_email_feedback(
    email_id: str, payload: EmailFeedback, db: Session = Depends(get_db)
):
    email = db.query(Email).filter(Email.id == email_id).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")

    parts = []
    if payload.expectedClassification:
        parts.append(f"Expected category: {payload.expectedClassification}")
        if payload.applyCorrection:
            email.classification = payload.expectedClassification
    if payload.expectedPriority:
        parts.append(f"Expected priority: {payload.expectedPriority}")
        if payload.applyCorrection:
            email.priority = payload.expectedPriority
    if payload.reason:
        parts.append(f"Note: {payload.reason.strip()}")

    email.feedback_note = " | ".join(parts) if parts else "Marked for label review"
    db.commit()
    db.refresh(email)
    data = serialize_email(email)
    broadcaster.publish("email_updated", data)
    return data


@router.post("/{email_id}/reply")
def save_or_send_reply(
    email_id: str, payload: EmailReplyRequest, db: Session = Depends(get_db)
):
    email = db.query(Email).filter(Email.id == email_id).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")

    email.reply_draft = payload.replyDraft
    if payload.send:
        email.unread = False
        email.triaged = True

    db.commit()
    db.refresh(email)
    data = serialize_email(email)
    broadcaster.publish("email_updated", data)
    return data


@router.post("/{email_id}/snooze")
def snooze_email(
    email_id: str, payload: EmailSnoozeRequest, db: Session = Depends(get_db)
):
    email = db.query(Email).filter(Email.id == email_id).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")

    until = datetime.now(timezone.utc) + timedelta(minutes=max(5, payload.minutes))
    email.snoozed_until = until.isoformat()
    email.unread = False

    db.commit()
    db.refresh(email)
    data = serialize_email(email)
    broadcaster.publish("email_updated", data)
    return data
