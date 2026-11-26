from datetime import timedelta

from sqlalchemy import select

from app.core.security import AuthLimiter, hash_token
from app.models.user import LoginSession, User, utcnow


def test_registration_login_profile_and_logout(client, account, db):
    user = account()
    assert "password_hash" not in user
    stored = db.get(User, user["id"])
    assert stored.password_hash.startswith("$argon2")
    token = client.cookies["feira_session"]
    assert db.scalar(select(LoginSession)).token_hash == hash_token(token)
    assert client.get("/api/auth/me").json()["id"] == user["id"]
    assert (
        client.patch(
            "/api/auth/me",
            json={"name": "Novo Nome", "city": "Pouso Alegre", "state": "mg", "bio": "Olá"},
        ).json()["state"]
        == "MG"
    )
    assert client.post("/api/auth/logout").status_code == 204
    client.cookies.set("feira_session", token)
    assert client.get("/api/auth/me").status_code == 401


def test_public_admin_registration_and_role_escalation_are_rejected(client, account):
    user = account()
    assert (
        client.patch(
            "/api/auth/me", json={"name": "Teste", "city": "Teste", "state": "MG", "role": "admin"}
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/auth/register", json={**user, "password": "senha-segura-123", "role": "admin"}
        ).status_code
        == 422
    )


def test_duplicate_email_and_invalid_password(client, account):
    account()
    data = dict(
        name="Teste",
        city="Teste",
        state="MG",
        role="customer",
        email="CUSTOMER@example.com",
        password="senha-segura-123",
    )
    assert client.post("/api/auth/register", json=data).status_code == 409
    assert (
        client.post(
            "/api/auth/login", json={"email": "customer@example.com", "password": "wrong"}
        ).status_code
        == 401
    )
    data.update(email="other@example.com", password="short")
    assert client.post("/api/auth/register", json=data).status_code == 422


def test_expired_session_and_suspended_user(client, account, db):
    user = account()
    session = db.scalar(select(LoginSession))
    session.expires_at = utcnow() - timedelta(seconds=1)
    db.commit()
    assert client.get("/api/auth/me").status_code == 401
    session.expires_at = utcnow() + timedelta(hours=1)
    db.get(User, user["id"]).is_active = False
    db.commit()
    assert client.get("/api/auth/me").status_code == 401


def test_csrf_and_rate_limit(client):
    assert (
        client.post("/api/auth/logout", headers={"Origin": "https://evil.test"}).status_code == 403
    )
    assert client.post("/api/auth/logout", headers={"X-Requested-With": ""}).status_code == 403
    limiter = AuthLimiter()
    assert all(limiter.allow("ip") for _ in range(30))
    assert not limiter.allow("ip")


def test_validation_does_not_echo_password(client):
    response = client.post("/api/auth/register", json={"password": "private-input"})
    assert response.status_code == 422
    assert "private-input" not in response.text


def test_ready_endpoint_checks_database(client):
    assert client.get("/health/ready").json() == {"status": "ready"}
