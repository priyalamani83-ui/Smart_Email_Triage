from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Email, EmailCreate, EmailUpdate
from ..services import triage_email

router = APIRouter(prefix="/api/emails", tags=["emails"])


def serialize_email(email: Email) -> dict:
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
        "triaged": email.triaged,
        "ticketId": email.ticket_id,
        "unread": email.unread,
    }


@router.get("")
def list_emails(db: Session = Depends(get_db)):
    emails = db.query(Email).order_by(Email.created_at.desc()).all()
    return [serialize_email(email) for email in emails]


@router.post("")
def create_email(payload: EmailCreate, db: Session = Depends(get_db)):
    count = db.query(Email).count()
    classification, priority, confidence, suggested_action = triage_email(
        payload.subject, payload.body
    )
    email = Email(
        id=f"EML-{109 + count}",
        sender_name=payload.senderName,
        sender_email=payload.senderEmail,
        company=payload.company,
        subject=payload.subject,
        preview=payload.preview or payload.body[:180],
        body=payload.body,
        received_at="Just now",
        classification=classification,
        priority=priority,
        confidence=confidence,
        suggested_action=suggested_action,
        triaged=False,
        ticket_id=None,
        unread=True,
    )
    db.add(email)
    db.commit()
    db.refresh(email)
    return serialize_email(email)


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

    db.commit()
    db.refresh(email)
    return serialize_email(email)
