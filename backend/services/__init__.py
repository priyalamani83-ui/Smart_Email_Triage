"""Business logic and email triage services package."""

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

    if any(word in text for word in ("security", "oauth", "breach", "token")):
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
