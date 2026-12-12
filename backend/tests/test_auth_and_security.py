def test_health_endpoint(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_data_endpoints_require_authentication(client):
    for path in (
        "/api/emails",
        "/api/tickets",
        "/api/settings",
        "/api/metrics",
        "/api/events",
        "/api/auth/me",
    ):
        response = client.get(path)
        assert response.status_code == 401, path


def test_reset_requires_authentication(client):
    assert client.post("/api/reset").status_code == 401


def test_unknown_email_cannot_use_seeded_password(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "triage2026"},
    )
    assert response.status_code == 401
    assert "triage2026" not in response.text


def test_wrong_password_rejected_without_hint(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "admin@triageops.io", "password": "wrong-password"},
    )
    assert response.status_code == 401
    assert "Invalid email or password." in response.text
    assert "Try " not in response.text


def test_admin_login_sets_httponly_cookie_and_me_works(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "admin@triageops.io", "password": "triage2026"},
    )
    assert response.status_code == 200
    assert response.json()["user"]["isAdmin"] is True
    cookie_header = response.headers.get("set-cookie", "")
    assert "triage_token=" in cookie_header
    assert "HttpOnly" in cookie_header

    me = client.get("/api/auth/me")
    assert me.status_code == 200
    assert me.json()["user"]["email"] == "admin@triageops.io"


def test_bearer_token_still_accepted(client):
    login = client.post(
        "/api/auth/login",
        json={"email": "demo@triageops.io", "password": "demo1234"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]
    response = client.get(
        "/api/emails", headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200


def test_non_admin_cannot_reset(analyst_client):
    assert analyst_client.post("/api/reset").status_code == 403


def test_admin_can_reset(admin_client):
    assert admin_client.post("/api/reset").status_code == 200


def test_login_rate_limit_after_five_failures(client):
    statuses = []
    for _ in range(5):
        response = client.post(
            "/api/auth/login",
            json={
                "email": "admin@triageops.io",
                "password": "brute-force-guess",
            },
        )
        statuses.append(response.status_code)
    assert statuses == [401] * 5

    blocked = client.post(
        "/api/auth/login",
        json={
            "email": "admin@triageops.io",
            "password": "brute-force-guess",
        },
    )
    assert blocked.status_code == 429
    assert "Retry-After" in blocked.headers


def test_logout_clears_session_cookie(admin_client):
    assert admin_client.post("/api/auth/logout").status_code == 200
    assert admin_client.get("/api/auth/me").status_code == 401


def test_single_link_spa_serving(client):
    root = client.get("/")
    assert root.status_code == 200
    assert "text/html" in root.headers.get("content-type", "")
    assert 'id="root"' in root.text

    for path in ("/inbox", "/board", "/settings"):
        deep_link = client.get(path)
        assert deep_link.status_code == 200, path
        assert 'id="root"' in deep_link.text, path

    missing_api = client.get("/api/does-not-exist")
    assert missing_api.status_code == 404
    assert "application/json" in missing_api.headers.get("content-type", "")
