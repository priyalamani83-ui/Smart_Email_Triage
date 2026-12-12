"""Entry point for the FastAPI backend application."""

from __future__ import annotations

import asyncio
import logging
import os
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.orm import Session

from .database import Base, SessionLocal, engine, get_db
from .events import broadcaster
from .models import Email, RevokedToken, Ticket, WorkspaceSettings
from .routes.auth import IS_PRODUCTION, get_current_admin_user, get_current_user
from .routes.auth import router as auth_router
from .routes.emails import router as emails_router
from .routes.settings import DEFAULT_SLA_TARGETS, router as settings_router
from .routes.tickets import router as tickets_router
from .services.seed_users import seed_development_users


def _iso_offset(minutes: int) -> str:
    return (datetime.now(timezone.utc) + timedelta(minutes=minutes)).isoformat()


def _dt_offset(hours: int) -> datetime:
    return (datetime.now(timezone.utc) - timedelta(hours=hours)).replace(tzinfo=None)


def build_sample_emails() -> list[dict]:
    return [
        {
            "id": "EML-101",
            "sender_name": "Ananya Sharma",
            "sender_email": "ananya.sharma@finscale.io",
            "company": "FinScale Technologies",
            "subject": "Production API returning 503 errors across Mumbai region",
            "preview": "Our payment webhook pipeline has been failing with HTTP 503 since 09:40 IST...",
            "body": (
                "Hi Support Team,\n\n"
                "Our production payment webhook pipeline has been failing with HTTP 503 errors "
                "since 09:40 IST in the Mumbai region. Roughly 1,400 transactions per minute are stalling.\n\n"
                "We need immediate engineering escalation and an incident bridge link as per our Enterprise SLA.\n\n"
                "Regards,\nAnanya Sharma\nVP Engineering, FinScale Technologies"
            ),
            "received_at": "10 mins ago",
            "classification": "Technical Issue",
            "priority": "Critical",
            "confidence": 98,
            "suggested_action": "Escalate to SRE On-Call and link to Incident #INC-409",
            "ai_summary": "FinScale reports HTTP 503 failures impacting ~1,400 tx/min on Mumbai payment webhooks; Enterprise SLA incident bridge requested.",
            "sentiment": "Urgent",
            "reply_draft": "Hi Ananya,\n\nWe have escalated the Mumbai region 503 webhook outage directly to our SRE on-call team under Incident #INC-409. Joining details for the bridge are being provisioned now.\n\nBest regards,\nSupport Operations",
            "triaged": True,
            "ticket_id": "TKT-2041",
            "unread": True,
            "created_at": _dt_offset(0),
        },
        {
            "id": "EML-102",
            "sender_name": "Rohan Mehta",
            "sender_email": "rmehta@medgridhealth.org",
            "company": "MedGrid Health",
            "subject": "Urgent: Suspicious OAuth token activity detected on admin tenant",
            "preview": "We noticed unrecognized API token generation from an unknown IP range at 03:15 AM...",
            "body": (
                "Hello Security Team,\n\n"
                "During our morning audit we noticed unrecognized OAuth token creation on our primary "
                "admin tenant from an unfamiliar IP block (185.x.x.x).\n\n"
                "Please temporarily lock external token issuance and send us the full audit log export immediately.\n\n"
                "Thanks,\nRohan Mehta\nCISO, MedGrid Health"
            ),
            "received_at": "28 mins ago",
            "classification": "Security",
            "priority": "Critical",
            "confidence": 99,
            "suggested_action": "Revoke active OAuth tokens and notify Security Response",
            "ai_summary": "MedGrid Health CISO detected unauthorized OAuth token creation from IP 185.x.x.x and requests immediate session revocation and audit logs.",
            "sentiment": "Urgent",
            "reply_draft": "Hi Rohan,\n\nWe are locking external token issuance on your admin tenant and preparing the full audit log export with our Security Response team right away.\n\nBest regards,\nSecurity Operations",
            "triaged": True,
            "ticket_id": "TKT-2042",
            "unread": True,
            "created_at": _dt_offset(1),
        },
        {
            "id": "EML-103",
            "sender_name": "Priya Nair",
            "sender_email": "priya.nair@brightcart.in",
            "company": "BrightCart Retail",
            "subject": "Duplicate invoice charged twice for April Enterprise plan",
            "preview": "Invoice #INV-8831 was debited twice on our corporate card yesterday ($2,400 x 2)...",
            "body": (
                "Hi Billing Team,\n\n"
                "We were charged twice for Invoice #INV-8831 on our corporate Visa card yesterday ($2,400 each). "
                "Our finance team is closing monthly books tomorrow.\n\n"
                "Could you process the duplicate reversal and confirm the refund reference ID?\n\n"
                "Best,\nPriya Nair\nFinance Controller, BrightCart Retail"
            ),
            "received_at": "1 hr ago",
            "classification": "Billing",
            "priority": "High",
            "confidence": 95,
            "suggested_action": "Verify Stripe settlement log and issue duplicate refund",
            "ai_summary": "BrightCart Retail requests urgent reversal of a duplicate $2,400 charge on Invoice #INV-8831 before monthly close.",
            "sentiment": "Negative",
            "reply_draft": "Hi Priya,\n\nThank you for flagging Invoice #INV-8831. Our billing team is verifying the Stripe settlement log and will send your refund reference ID shortly.\n\nBest regards,\nBilling Support",
            "triaged": True,
            "ticket_id": "TKT-2039",
            "unread": True,
            "created_at": _dt_offset(3),
        },
        {
            "id": "EML-104",
            "sender_name": "Vikram Desai",
            "sender_email": "vdesai@logipulse.com",
            "company": "LogiPulse Supply Chain",
            "subject": "SSO SAML login failing for 45 newly onboarded warehouse operators",
            "preview": "After updating Okta certificate metadata, new operators receive 'Invalid Assertion'...",
            "body": (
                "Hi Team,\n\n"
                "After rotating our Okta SAML certificate this morning, 45 newly onboarded warehouse operators "
                "are blocked with an 'Invalid Assertion Signature' error.\n\n"
                "Please help verify our metadata XML.\n\nVikram Desai\nIT Operations, LogiPulse"
            ),
            "received_at": "2 hrs ago",
            "classification": "Account Access",
            "priority": "High",
            "confidence": 94,
            "suggested_action": "Inspect SAML X.509 thumbprint and re-sync Okta metadata",
            "ai_summary": "45 warehouse operators at LogiPulse are blocked by SAML Invalid Assertion Signature errors after an Okta certificate rotation.",
            "sentiment": "Negative",
            "reply_draft": "Hi Vikram,\n\nWe can help re-sync your Okta X.509 certificate metadata. Could you confirm the SHA-256 thumbprint from your active Okta app?\n\nBest regards,\nIdentity & Access Team",
            "triaged": False,
            "ticket_id": None,
            "unread": False,
            "created_at": _dt_offset(18),
        },
        {
            "id": "EML-105",
            "sender_name": "Meera Krishnan",
            "sender_email": "meera@eduspark.edu.in",
            "company": "EduSpark Learning",
            "subject": "SLA credit request for Tuesday analytics dashboard downtime",
            "preview": "Our reporting portal was unavailable for 2 hours 15 minutes during exam week...",
            "body": (
                "Dear Account Manager,\n\n"
                "During Tuesday's exam analytics window, our reporting dashboard experienced 2 hours and 15 minutes "
                "of downtime. Under our Gold SLA tier, we would like to submit an SLA service credit request.\n\n"
                "Warm regards,\nMeera Krishnan\nDirector of Ops, EduSpark"
            ),
            "received_at": "3 hrs ago",
            "classification": "Refund / SLA",
            "priority": "Medium",
            "confidence": 91,
            "suggested_action": "Validate uptime logs against Gold SLA threshold (99.9%)",
            "ai_summary": "EduSpark requests a Gold SLA credit review for 2h 15m of reporting portal downtime during exam analytics.",
            "sentiment": "Neutral",
            "reply_draft": "Hi Meera,\n\nThank you for sharing your timestamp logs. We are auditing Tuesday's incident window against your Gold SLA threshold and will follow up with credit details.\n\nBest regards,\nAccount Operations",
            "triaged": True,
            "ticket_id": "TKT-2036",
            "unread": False,
            "created_at": _dt_offset(28),
        },
        {
            "id": "EML-106",
            "sender_name": "Arjun Kapoor",
            "sender_email": "arjun.k@nexapay.co",
            "company": "NexaPay",
            "subject": "Database export CSV timing out for >100k rows",
            "preview": "Whenever our compliance team exports quarterly logs above 100k records, the browser times out...",
            "body": (
                "Hi Support,\n\n"
                "Whenever our compliance team tries to export quarterly transaction logs exceeding 100,000 rows, "
                "the CSV download times out at 60 seconds.\n\n"
                "Is there an asynchronous export option or CLI endpoint we should use?\n\nThanks,\nArjun Kapoor"
            ),
            "received_at": "5 hrs ago",
            "classification": "Technical Issue",
            "priority": "Medium",
            "confidence": 89,
            "suggested_action": "Share async export API docs & queue background job fix",
            "ai_summary": "NexaPay hits a 60s browser timeout exporting >100k compliance rows and asks for an async export endpoint.",
            "sentiment": "Neutral",
            "reply_draft": "Hi Arjun,\n\nFor exports above 50k rows we recommend our asynchronous `/v2/exports/jobs` endpoint so downloads complete cleanly in the background.\n\nBest regards,\nDeveloper Support",
            "triaged": False,
            "ticket_id": None,
            "unread": False,
            "created_at": _dt_offset(42),
        },
        {
            "id": "EML-107",
            "sender_name": "Sneha Kulkarni",
            "sender_email": "sneha@cloudnest.dev",
            "company": "CloudNest Studio",
            "subject": "Request to support custom webhook headers for Slack & Jira bridges",
            "preview": "Our internal security gateway requires a custom X-Gateway-Key header on outbound webhooks...",
            "body": (
                "Hey Product Team,\n\n"
                "We love the real-time triage webhooks! To connect them directly to our internal Jira bridge, "
                "our API gateway requires a configurable custom header (X-Gateway-Key).\n\n"
                "Best,\nSneha Kulkarni\nPlatform Lead, CloudNest"
            ),
            "received_at": "Yesterday",
            "classification": "Feature Request",
            "priority": "Low",
            "confidence": 96,
            "suggested_action": "Log enhancement under Integrations Backlog #FEAT-118",
            "ai_summary": "CloudNest Studio requests support for custom outbound webhook headers (X-Gateway-Key) for their Jira bridge.",
            "sentiment": "Positive",
            "reply_draft": "Hi Sneha,\n\nThanks for the thoughtful feedback! We have logged custom outbound webhook headers under #FEAT-118 for our integrations roadmap.\n\nBest regards,\nProduct Support",
            "triaged": False,
            "ticket_id": None,
            "unread": False,
            "created_at": _dt_offset(68),
        },
        {
            "id": "EML-108",
            "sender_name": "Karthik Iyer",
            "sender_email": "kiyer@veloxfreight.in",
            "company": "Velox Freight",
            "subject": "Critical: Fleet dispatch alerts delayed by 40+ minutes",
            "preview": "Dispatch notification emails and SMS triggers are queued with severe latency since midnight...",
            "body": (
                "Urgent Support,\n\n"
                "Our fleet dispatch alerts have been delayed by 40+ minutes since midnight IST. "
                "Drivers are missing dock schedules at three hubs.\n\n"
                "Please inspect our notification queue workers immediately.\n\nKarthik Iyer\nHead of Logistics, Velox Freight"
            ),
            "received_at": "42 mins ago",
            "classification": "Technical Issue",
            "priority": "Critical",
            "confidence": 97,
            "suggested_action": "Inspect notification queue backlog and scale worker pods",
            "ai_summary": "Velox Freight reports 40+ min dispatch alert delays affecting dock schedules across three hubs.",
            "sentiment": "Urgent",
            "reply_draft": "Hi Karthik,\n\nWe are inspecting the notification queue backlog and scaling worker pods right now to clear your dispatch alerts.\n\nBest regards,\nSRE Support",
            "triaged": True,
            "ticket_id": "TKT-2040",
            "unread": True,
            "created_at": _dt_offset(90),
        },
    ]


def build_sample_tickets() -> list[dict]:
    return [
        {
            "id": "TKT-2041",
            "email_id": "EML-101",
            "title": "Resolve Mumbai region HTTP 503 payment webhook outage",
            "customer": "FinScale Technologies",
            "classification": "Technical Issue",
            "priority": "Critical",
            "status": "In Progress",
            "assignee": "Devika R.",
            "sla_label": "Due in 14m",
            "sla_due_at": _iso_offset(14),
            "is_overdue": False,
            "updated_at": "5 mins ago",
            "created_at": _dt_offset(1),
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
            "sla_due_at": _iso_offset(-18),
            "is_overdue": True,
            "updated_at": "12 mins ago",
            "created_at": _dt_offset(2),
        },
        {
            "id": "TKT-2040",
            "email_id": "EML-108",
            "title": "Fix 40-min latency on Velox fleet dispatch alert queue",
            "customer": "Velox Freight",
            "classification": "Technical Issue",
            "priority": "Critical",
            "status": "Pending",
            "assignee": "Unassigned",
            "sla_label": "Due in 8m",
            "sla_due_at": _iso_offset(8),
            "is_overdue": False,
            "updated_at": "35 mins ago",
            "created_at": _dt_offset(4),
        },
        {
            "id": "TKT-2039",
            "email_id": "EML-103",
            "title": "Reverse duplicate $2,400 charge for Invoice #INV-8831",
            "customer": "BrightCart Retail",
            "classification": "Billing",
            "priority": "High",
            "status": "Waiting on Customer",
            "assignee": "Neha P.",
            "sla_label": "Due in 75m",
            "sla_due_at": _iso_offset(75),
            "is_overdue": False,
            "updated_at": "45 mins ago",
            "created_at": _dt_offset(6),
        },
        {
            "id": "TKT-2036",
            "email_id": "EML-105",
            "title": "Audit Gold SLA downtime credit for EduSpark reporting portal",
            "customer": "EduSpark Learning",
            "classification": "Refund / SLA",
            "priority": "Medium",
            "status": "Pending",
            "assignee": "Aman V.",
            "sla_label": "Overdue by 42m",
            "sla_due_at": _iso_offset(-42),
            "is_overdue": True,
            "updated_at": "2 hrs ago",
            "created_at": _dt_offset(24),
        },
        {
            "id": "TKT-2033",
            "email_id": None,
            "title": "Update webhook retry backoff policy for Enterprise tier",
            "customer": "ZestCommerce",
            "classification": "Technical Issue",
            "priority": "Medium",
            "status": "In Progress",
            "assignee": "Devika R.",
            "sla_label": "Due in 3h",
            "sla_due_at": _iso_offset(180),
            "is_overdue": False,
            "updated_at": "4 hrs ago",
            "created_at": _dt_offset(30),
        },
        {
            "id": "TKT-2030",
            "email_id": None,
            "title": "Provision sandbox API keys for hackathon partner onboarding",
            "customer": "ApexLabs India",
            "classification": "Account Access",
            "priority": "Low",
            "status": "Resolved",
            "assignee": "Neha P.",
            "sla_label": "Completed",
            "sla_due_at": _iso_offset(240),
            "is_overdue": False,
            "updated_at": "Yesterday",
            "created_at": _dt_offset(48),
            "resolved_at": _dt_offset(46),
        },
    ]


def ensure_sqlite_columns() -> None:
    """Safely add newly introduced columns to an existing SQLite database."""
    migrations = {
        "emails": {
            "ai_summary": "TEXT NOT NULL DEFAULT ''",
            "sentiment": "VARCHAR NOT NULL DEFAULT 'Neutral'",
            "reply_draft": "TEXT NOT NULL DEFAULT ''",
            "snoozed_until": "VARCHAR",
            "feedback_note": "TEXT",
        },
        "tickets": {
            "sla_due_at": "VARCHAR",
            "snoozed_until": "VARCHAR",
            "created_at": "DATETIME",
            "resolved_at": "DATETIME",
        },
    }
    with engine.begin() as conn:
        for table, columns in migrations.items():
            existing = {
                row[1]
                for row in conn.execute(text(f"PRAGMA table_info({table})")).fetchall()
            }
            for col_name, col_def in columns.items():
                if col_name not in existing:
                    conn.execute(
                        text(f"ALTER TABLE {table} ADD COLUMN {col_name} {col_def}")
                    )


def _seed_demo_content_enabled() -> bool:
    explicitly_enabled = os.getenv("TRIAGE_SEED_DEMO_USERS", "").strip().lower() in {
        "1",
        "true",
        "yes",
        "on",
    }
    return explicitly_enabled or not IS_PRODUCTION


def seed_database(db: Session) -> None:
    # Fake customer data is development/demo content only. It must not be
    # silently inserted into a production workspace.
    if _seed_demo_content_enabled():
        if db.query(Email).count() == 0:
            db.add_all(Email(**email) for email in build_sample_emails())
        if db.query(Ticket).count() == 0:
            db.add_all(Ticket(**ticket) for ticket in build_sample_tickets())
    if db.query(WorkspaceSettings).count() == 0:
        import json

        db.add(
            WorkspaceSettings(
                id=1,
                gmail_connected=False,
                gmail_address="",
                sla_targets_json=json.dumps(DEFAULT_SLA_TARGETS),
                theme="system",
            )
        )
    db.commit()


def cleanup_revoked_tokens(db: Session) -> None:
    """Remove revocation rows whose JWTs have already expired."""
    now_naive = datetime.now(timezone.utc).replace(tzinfo=None)
    db.query(RevokedToken).filter(RevokedToken.expires_at <= now_naive).delete(
        synchronize_session=False
    )
    db.commit()


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    # PRAGMA-based column patching is SQLite-only; Postgres schemas are
    # created fresh by create_all above.
    if engine.dialect.name == "sqlite":
        ensure_sqlite_columns()
    db = SessionLocal()
    try:
        seed_development_users(db)
        seed_database(db)
        cleanup_revoked_tokens(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Smart Email Triage & Action Board System",
    lifespan=lifespan,
)

logger = logging.getLogger("triage.main")

_MUTATING_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


def _origin_is_allowed(origin: str, allowed_origins: list[str]) -> bool:
    if origin in allowed_origins or "*" in allowed_origins:
        return True
    # The built frontend and API share an origin in single-link mode, so a
    # same-host Origin is always valid even without explicit CORS config.
    allowed_hosts = {
        origin_value.split("://", 1)[-1]
        for origin_value in allowed_origins
        if "://" in origin_value
    }
    request_host = origin.split("://", 1)[-1]
    return request_host in allowed_hosts


class SecurityHeadersMiddleware:
    """Pure ASGI middleware: security headers + same-site CSRF guard.

    Cookie-authenticated mutating requests must either:
    * carry an Authorization header (non-browser/API clients), or
    * send an Origin header belonging to an allowlisted origin, or
    * send no Origin header at all (non-browser clients).

    This blocks classic cross-site form/fetch CSRF while preserving the
    single-origin app and legitimate cross-origin deployments configured via
    CORS_ORIGINS. ``Sec-Fetch-Site: cross-site`` is also rejected for
    cookie-authenticated mutations.
    """

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope.get("type") != "http":
            await self.app(scope, receive, send)
            return

        headers = {
            key.decode("latin-1").lower(): value.decode("latin-1")
            for key, value in scope.get("headers", [])
        }
        method = scope.get("method", "GET").upper()
        path = scope.get("path", "")

        if method in _MUTATING_METHODS and path.startswith("/api/") and path != "/api/auth/login":
            fetch_site = headers.get("sec-fetch-site", "").lower()
            has_authorization = bool(headers.get("authorization"))
            has_cookie = "triage_token=" in headers.get("cookie", "")
            origin = headers.get("origin", "").rstrip("/")

            if has_cookie and not has_authorization and fetch_site == "cross-site":
                response = JSONResponse(
                    status_code=403,
                    content={"detail": "Cross-site request rejected"},
                )
                await response(scope, receive, send)
                return

            if (
                has_cookie
                and not has_authorization
                and origin
                and not _origin_is_allowed(origin, CORS_ORIGINS)
            ):
                response = JSONResponse(
                    status_code=403,
                    content={"detail": "Cross-origin request rejected"},
                )
                await response(scope, receive, send)
                return

        async def send_with_headers(message):
            if message["type"] == "http.response.start":
                response_headers = list(message.get("headers", []))
                existing = {
                    key.decode("latin-1").lower() for key, _ in response_headers
                }

                def set_header(name: str, value: str) -> None:
                    if name.lower() not in existing:
                        response_headers.append(
                            (name.encode("latin-1"), value.encode("latin-1"))
                        )

                set_header("X-Content-Type-Options", "nosniff")
                set_header("X-Frame-Options", "DENY")
                set_header("Referrer-Policy", "same-origin")
                set_header(
                    "Content-Security-Policy",
                    "default-src 'self'; "
                    "script-src 'self'; "
                    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
                    "font-src 'self' https://fonts.gstatic.com data:; "
                    "img-src 'self' data: blob:; "
                    "connect-src 'self'; "
                    "frame-ancestors 'none'; "
                    "base-uri 'self'; "
                    "form-action 'self'",
                )
                set_header(
                    "Permissions-Policy",
                    "camera=(), microphone=(), geolocation=(), payment=()",
                )
                if IS_PRODUCTION:
                    set_header(
                        "Strict-Transport-Security",
                        "max-age=31536000; includeSubDomains",
                    )
                message = {**message, "headers": response_headers}
            await send(message)

        await self.app(scope, receive, send_with_headers)

# Comma-separated allowlist via CORS_ORIGINS, e.g.
# "http://localhost:5173,https://your-frontend.example.com".
# Wildcard "*" is only honoured outside production; in production the
# fallback is localhost-only so the API is not silently world-readable.
_cors_env = os.getenv("CORS_ORIGINS", "").strip()
if _cors_env:
    CORS_ORIGINS = [origin.strip() for origin in _cors_env.split(",") if origin.strip()]
else:
    _runtime_environment = os.getenv("ENVIRONMENT", "development").strip().lower()
    _is_production_host = bool(
        os.getenv("RENDER") or os.getenv("RAILWAY_ENVIRONMENT") or os.getenv("FLY_APP_NAME")
    )
    if _runtime_environment in {"production", "prod"} or _is_production_host:
        CORS_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]
    else:
        CORS_ORIGINS = ["*"]

app.add_middleware(SecurityHeadersMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "PUT", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth_router)
app.include_router(emails_router)
app.include_router(tickets_router)
app.include_router(settings_router)


@app.get("/api/health")
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        logger.exception("Database health check failed")
        return JSONResponse(
            status_code=503,
            content={"status": "error", "message": "Database unavailable"},
        )
    return {"status": "ok", "message": "Smart Email Triage API is ready"}


@app.get("/api/metrics")
def get_metrics(
    db: Session = Depends(get_db),
    _user: dict = Depends(get_current_user),
):
    emails = db.query(Email).all()
    tickets = db.query(Ticket).all()

    now = datetime.now(timezone.utc)
    breached = 0
    for t in tickets:
        if t.status == "Resolved":
            continue
        if t.sla_due_at:
            try:
                due = datetime.fromisoformat(t.sla_due_at)
                if due.tzinfo is None:
                    due = due.replace(tzinfo=timezone.utc)
                if due < now:
                    breached += 1
                    continue
            except ValueError:
                pass
        if t.is_overdue:
            breached += 1

    resolved_durations = []
    for t in tickets:
        if t.resolved_at and t.created_at:
            mins = max(1, int((t.resolved_at - t.created_at).total_seconds() // 60))
            resolved_durations.append(mins)
    avg_response_mins = (
        round(sum(resolved_durations) / len(resolved_durations))
        if resolved_durations
        else 24
    )

    return {
        "totalEmails": len(emails),
        "criticalOpen": sum(
            1 for e in emails if e.priority == "Critical" and not e.triaged
        )
        + sum(
            1
            for t in tickets
            if t.priority == "Critical" and t.status != "Resolved"
        ),
        "slaBreached": breached,
        "avgResponseMinutes": avg_response_mins,
    }


@app.get("/api/events")
async def stream_events(
    request: Request,
    _user: dict = Depends(get_current_user),
):
    subscriber = broadcaster.subscribe()
    _, queue = subscriber

    async def event_generator():
        try:
            yield broadcaster.format_sse(
                "connected",
                {"status": "live", "timestamp": datetime.now(timezone.utc).isoformat()},
            )
            while True:
                if await request.is_disconnected():
                    break
                try:
                    event = await asyncio.wait_for(queue.get(), timeout=15.0)
                    yield broadcaster.format_sse(event["type"], event)
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
        finally:
            broadcaster.unsubscribe(subscriber)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/api/reset")
def reset_demo(_user: dict = Depends(get_current_admin_user)):
    db = SessionLocal()
    try:
        db.query(Email).delete()
        db.query(Ticket).delete()
        db.commit()
        seed_database(db)
        broadcaster.publish("workspace_reset", {"status": "reset"})
        return {"status": "ok", "message": "Demo data reset"}
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Single-origin mode: serve the built React frontend from this same process,
# so the whole app runs from one link (e.g. http://127.0.0.1:8000).
# The frontend must be built first:  npm run build   (outputs frontend/dist)
# Override the location with FRONTEND_DIST=/path/to/dist if needed.
# ---------------------------------------------------------------------------


def _resolve_frontend_dist() -> str:
    override = os.getenv("FRONTEND_DIST", "").strip()
    if override:
        return override
    return os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "frontend",
        "dist",
    )


FRONTEND_DIST = _resolve_frontend_dist()
FRONTEND_INDEX = os.path.join(FRONTEND_DIST, "index.html")

if os.path.isfile(FRONTEND_INDEX):
    app.mount(
        "/assets",
        StaticFiles(directory=os.path.join(FRONTEND_DIST, "assets")),
        name="frontend-assets",
    )

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_frontend(full_path: str):
        """SPA fallback: real files win; everything else gets index.html so
        React Router deep links (/inbox, /board, /settings) work on refresh.
        Unknown /api paths stay JSON 404s instead of returning HTML."""
        if full_path == "api" or full_path.startswith("api/"):
            return JSONResponse(
                status_code=404, content={"detail": "Not Found"}
            )
        # Resolve and verify containment so encoded/decoded ../ segments can
        # never escape the built frontend directory.
        frontend_root = os.path.realpath(FRONTEND_DIST)
        candidate = os.path.realpath(os.path.join(frontend_root, full_path))
        if full_path and candidate.startswith(frontend_root + os.sep):
            if os.path.isfile(candidate):
                return FileResponse(candidate)
        return FileResponse(FRONTEND_INDEX)

else:
    logger.warning(
        "Frontend build not found at %s — API-only mode. "
        "Run `npm run build` so this server can also serve the UI "
        "from a single link.",
        FRONTEND_DIST,
    )
