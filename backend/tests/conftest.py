import os

os.environ.setdefault("TRIAGE_JWT_SECRET", "pytest-secret-at-least-32-characters-long")
os.environ.setdefault("ENVIRONMENT", "development")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from backend.database import Base, get_db
from backend.main import app, seed_database
from backend.routes.auth import reset_login_rate_limits
from backend.services.seed_users import seed_development_users

engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=__import__("sqlalchemy").StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(autouse=True)
def _reset_login_rate_limits():
    reset_login_rate_limits()
    yield
    reset_login_rate_limits()


@pytest.fixture()
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        seed_development_users(db, force=True)
        seed_database(db)
    finally:
        db.close()
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def admin_client(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "admin@triageops.io", "password": "triage2026"},
    )
    assert response.status_code == 200, response.text
    return client


@pytest.fixture()
def analyst_client(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "demo@triageops.io", "password": "demo1234"},
    )
    assert response.status_code == 200, response.text
    return client


@pytest.fixture()
def valid_email_payload():
    return {
        "senderName": "Test Sender",
        "senderEmail": "sender@example.com",
        "company": "Example Co",
        "subject": "Urgent outage on production API",
        "body": "Our production API is down and failing with urgent errors.",
    }
