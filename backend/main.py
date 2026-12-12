"""Entry point for the FastAPI backend application."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .database import Base, SessionLocal, engine
from .models import Email, Ticket
from .routes.emails import router as emails_router
from .routes.tickets import router as tickets_router


SAMPLE_EMAILS = [
    {
        "id": "EML-101",
        "sender_name": "Ananya Sharma",
        "sender_email": "ananya.sharma@finscale.io",
        "company": "FinScale Technologies",
        "subject": "Production API returning 503 errors across Mumbai region",
        "preview": "Our payment webhook pipeline has been failing with HTTP 503...",
        "body": "Our production payment webhook pipeline has been failing with HTTP 503 errors since 09:40 IST. We need immediate engineering escalation.",
        "received_at": "10 mins ago",
        "classification": "Technical Issue",
        "priority": "Critical",
        "confidence": 98,
        "suggested_action": "Escalate to SRE On-Call and open an incident bridge",
        "triaged": True,
        "ticket_id": "TKT-2041",
        "unread": True,
    },
    {
        "id": "EML-102",
        "sender_name": "Rohan Mehta",
        "sender_email": "rmehta@medgridhealth.org",
        "company": "MedGrid Health",
        "subject": "Urgent: Suspicious OAuth token activity",
        "preview": "Unrecognized API token generation was detected on the admin tenant...",
        "body": "Unrecognized OAuth token creation was detected on our primary admin tenant. Please revoke sessions and send the audit log.",
        "received_at": "28 mins ago",
        "classification": "Security",
        "priority": "Critical",
        "confidence": 99,
        "suggested_action": "Revoke active OAuth tokens and notify Security Response",
        "triaged": True,
        "ticket_id": "TKT-2042",
        "unread": True,
    },
]

SAMPLE_TICKETS = [
    {
        "id": "TKT-2041",
        "email_id": "EML-101",
        "title": "Resolve Mumbai region HTTP 503 payment webhook outage",
        "customer": "FinScale Technologies",
        "classification": "Technical Issue",
        "priority": "Critical",
        "status": "In Progress",
        "assignee": "Devika R.",
        "sla_label": "Due in 25m",
        "is_overdue": False,
        "updated_at": "5 mins ago",
    },
    {
        "id": "TKT-2042",
        "email_id": "EML-102",
        "title": "Revoke suspicious OAuth tokens and export audit log",
        "customer": "MedGrid Health",
        "classification": "Security",
        "priority": "Critical",
        "status": "Pending",
        "assignee": "Siddharth M.",
        "sla_label": "Overdue by 18m",
        "is_overdue": True,
        "updated_at": "12 mins ago",
    },
]


def seed_database(db: Session) -> None:
    if db.query(Email).count() == 0:
        db.add_all(Email(**email) for email in SAMPLE_EMAILS)
    if db.query(Ticket).count() == 0:
        db.add_all(Ticket(**ticket) for ticket in SAMPLE_TICKETS)
    db.commit()


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Smart Email Triage & Action Board System",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(emails_router)
app.include_router(tickets_router)


@app.get("/")
def health_check():
    return {"status": "ok", "message": "Smart Email Triage API is ready"}


@app.post("/api/reset")
def reset_demo():
    db = SessionLocal()
    try:
        db.query(Email).delete()
        db.query(Ticket).delete()
        db.commit()
        seed_database(db)
        return {"status": "ok", "message": "Demo data reset"}
    finally:
        db.close()
