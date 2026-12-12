def test_list_emails_and_pagination(admin_client):
    all_emails = admin_client.get("/api/emails")
    assert all_emails.status_code == 200
    assert len(all_emails.json()) == 8

    page = admin_client.get("/api/emails?limit=3&offset=2")
    assert page.status_code == 200
    assert len(page.json()) == 3
    assert page.json()[0]["id"] == all_emails.json()[2]["id"]

    invalid = admin_client.get("/api/emails?limit=0")
    assert invalid.status_code == 422


def test_create_email_uses_next_max_suffix_id(admin_client, valid_email_payload):
    first = admin_client.post("/api/emails", json=valid_email_payload)
    assert first.status_code == 200
    assert first.json()["id"] == "EML-109"

    second_payload = dict(valid_email_payload)
    second_payload["subject"] = "Billing invoice charged twice"
    second_payload["body"] = "We were charged twice and need a refund."
    second = admin_client.post("/api/emails", json=second_payload)
    assert second.status_code == 200
    assert second.json()["id"] == "EML-110"


def test_create_email_rejects_invalid_sender_email(
    admin_client, valid_email_payload
):
    payload = dict(valid_email_payload)
    payload["senderEmail"] = "not-an-email"
    assert admin_client.post("/api/emails", json=payload).status_code == 422


def test_create_email_rejects_blank_subject(admin_client, valid_email_payload):
    payload = dict(valid_email_payload)
    payload["subject"] = "   "
    assert admin_client.post("/api/emails", json=payload).status_code == 422


def test_update_retriage_feedback_reply_and_snooze(admin_client):
    updated = admin_client.patch(
        "/api/emails/EML-104", json={"priority": "Critical"}
    )
    assert updated.status_code == 200
    assert updated.json()["priority"] == "Critical"

    retriaged = admin_client.post("/api/emails/EML-104/retriage")
    assert retriaged.status_code == 200

    feedback = admin_client.post(
        "/api/emails/EML-104/feedback",
        json={
            "expectedClassification": "Account Access",
            "expectedPriority": "High",
            "reason": "SAML login issue",
            "applyCorrection": True,
        },
    )
    assert feedback.status_code == 200
    assert feedback.json()["classification"] == "Account Access"

    reply = admin_client.post(
        "/api/emails/EML-104/reply",
        json={"replyDraft": "We are investigating.", "send": True},
    )
    assert reply.status_code == 200
    assert reply.json()["triaged"] is True

    snoozed = admin_client.post(
        "/api/emails/EML-104/snooze", json={"minutes": 60}
    )
    assert snoozed.status_code == 200
    assert snoozed.json()["snoozedUntil"]


def test_snooze_rejects_excessive_minutes(admin_client):
    response = admin_client.post(
        "/api/emails/EML-104/snooze", json={"minutes": 999999}
    )
    assert response.status_code == 422


def test_missing_email_returns_404(admin_client):
    assert admin_client.patch("/api/emails/EML-999", json={}).status_code == 404
    assert admin_client.post("/api/emails/EML-999/retriage").status_code == 404


def test_list_tickets_and_pagination(admin_client):
    all_tickets = admin_client.get("/api/tickets")
    assert all_tickets.status_code == 200
    assert len(all_tickets.json()) == 7

    page = admin_client.get("/api/tickets?limit=2&offset=1")
    assert page.status_code == 200
    assert len(page.json()) == 2
    assert page.json()[0]["id"] == all_tickets.json()[1]["id"]


def test_create_ticket_from_email_uses_next_max_suffix_id(admin_client):
    created = admin_client.post("/api/tickets/from-email/EML-104")
    assert created.status_code == 200
    assert created.json()["id"] == "TKT-2043"

    # Idempotent for the same email.
    again = admin_client.post("/api/tickets/from-email/EML-104")
    assert again.status_code == 200
    assert again.json()["id"] == "TKT-2043"


def test_update_ticket_status_and_assignee(admin_client):
    updated = admin_client.patch(
        "/api/tickets/TKT-2042",
        json={"status": "In Progress", "assignee": "Priya L."},
    )
    assert updated.status_code == 200
    assert updated.json()["status"] == "In Progress"
    assert updated.json()["assignee"] == "Priya L."


def test_metrics_authenticated(admin_client):
    response = admin_client.get("/api/metrics")
    assert response.status_code == 200
    body = response.json()
    assert body["totalEmails"] == 8
    assert "criticalOpen" in body
    assert "slaBreached" in body


def test_settings_update_and_sla_bounds(admin_client):
    updated = admin_client.put(
        "/api/settings",
        json={
            "theme": "dark",
            "slaTargets": {
                "Critical": 15,
                "High": 60,
                "Medium": 120,
                "Low": 240,
            },
        },
    )
    assert updated.status_code == 200
    assert updated.json()["theme"] == "dark"
    assert updated.json()["slaTargets"]["Critical"] == 15

    invalid = admin_client.put(
        "/api/settings", json={"slaTargets": {"Critical": 0}}
    )
    assert invalid.status_code == 422
