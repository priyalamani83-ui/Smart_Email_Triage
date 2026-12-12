"""Business logic and email triage services package."""

from __future__ import annotations

CRITICAL_WORDS = (
    "outage",
    "downtime",
    "breach",
    "suspicious",
    "failing",
    "urgent",
    "critical",
    "401",
    "503",
)

HIGH_WORDS = ("refund", "charged twice", "failed", "blocked", "saml", "security")


def triage_email(subject: str, body: str) -> tuple[str, str, int, str]:
    text = f"{subject}\n{body}".lower()

    if any(word in text for word in ("security", "oauth", "breach", "token", "signature")):
        classification = "Security"
    elif any(word in text for word in ("invoice", "charge", "billing", "refund")):
        classification = "Billing"
    elif any(word in text for word in ("login", "sso", "saml", "access")):
        classification = "Account Access"
    elif any(word in text for word in ("sla", "credit", "downtime")):
        classification = "Refund / SLA"
    elif any(word in text for word in ("feature", "roadmap", "enhancement")):
        classification = "Feature Request"
    else:
        classification = "Technical Issue"

    if any(word in text for word in CRITICAL_WORDS):
        priority = "Critical"
        confidence = 96
    elif any(word in text for word in HIGH_WORDS):
        priority = "High"
        confidence = 92
    else:
        priority = "Medium"
        confidence = 82

    suggested_action = f"Review the {classification.lower()} and assign an owner"
    return classification, priority, confidence, suggested_action


def analyze_email(
    subject: str,
    body: str,
    sender_name: str = "Customer",
    company: str = "your organization",
) -> dict[str, str | int]:
    classification, priority, confidence, suggested_action = triage_email(subject, body)
    lower = f"{subject}\n{body}".lower()

    if priority == "Critical" or any(w in lower for w in ("urgent", "immediately", "outage", "failing")):
        sentiment = "Urgent"
    elif any(w in lower for w in ("twice", "blocked", "timeout", "delayed", "downtime", "error")):
        sentiment = "Negative"
    elif any(w in lower for w in ("love", "thanks", "roadmap", "feature")):
        sentiment = "Positive"
    else:
        sentiment = "Neutral"

    first_sentence = body.strip().split("\n")[0].strip()
    if len(first_sentence) > 140:
        first_sentence = f"{first_sentence[:137]}..."
    ai_summary = (
        f"{company} reported a {priority.lower()}-priority {classification.lower()} issue: "
        f"{subject}. {first_sentence}"
    )

    first_name = sender_name.split()[0] if sender_name else "there"
    reply_draft = (
        f"Hi {first_name},\n\n"
        f"Thank you for reaching out regarding \"{subject}\". "
        f"We have categorized this under {classification} ({priority} priority) "
        f"and routed it to our specialist team.\n\n"
        f"Next step on our end: {suggested_action}.\n\n"
        f"We will share a concrete update shortly.\n\n"
        f"Best regards,\nSupport Operations Team"
    )

    return {
        "classification": classification,
        "priority": priority,
        "confidence": confidence,
        "suggested_action": suggested_action,
        "sentiment": sentiment,
        "ai_summary": ai_summary,
        "reply_draft": reply_draft,
    }
