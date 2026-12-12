from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Email, Ticket, TicketUpdate

router = APIRouter(prefix="/api/tickets", tags=["tickets"])


def serialize_ticket(ticket: Ticket) -> dict:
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
        "isOverdue": ticket.is_overdue,
        "updatedAt": ticket.updated_at,
    }


@router.get("")
def list_tickets(db: Session = Depends(get_db)):
    tickets = db.query(Ticket).order_by(Ticket.id.desc()).all()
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

    next_number = 2043 + db.query(Ticket).count()
    ticket = Ticket(
        id=f"TKT-{next_number}",
        email_id=email.id,
        title=email.subject,
        customer=email.company,
        classification=email.classification,
        priority=email.priority,
        status="Pending",
        assignee="Unassigned",
        sla_label="Due in 30m" if email.priority == "Critical" else "Due in 4h",
        is_overdue=False,
        updated_at="Just now",
    )
    email.triaged = True
    email.ticket_id = ticket.id
    email.unread = False
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return serialize_ticket(ticket)


@router.patch("/{ticket_id}")
def update_ticket(ticket_id: str, payload: TicketUpdate, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    if payload.status is not None:
        ticket.status = payload.status
        if payload.status == "Resolved":
            ticket.is_overdue = False
            ticket.sla_label = "Completed"
    if payload.assignee is not None:
        ticket.assignee = payload.assignee
    ticket.updated_at = "Just now"

    db.commit()
    db.refresh(ticket)
    return serialize_ticket(ticket)
