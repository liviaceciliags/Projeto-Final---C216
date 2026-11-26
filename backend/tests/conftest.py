import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import create_app


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    with Session(engine, expire_on_commit=False) as session:
        yield session
    engine.dispose()


@pytest.fixture
def client(db):
    app = create_app()
    app.dependency_overrides[get_db] = lambda: db
    with TestClient(app, headers={"X-Requested-With": "FeiraDaTerra"}) as http:
        yield http


@pytest.fixture
def account(client):
    def create(role="customer", email=None):
        data = dict(
            name="Pessoa de Teste",
            email=email or f"{role}@example.com",
            password="senha-segura-123",
            role=role,
            city="Santa Rita do Sapucaí",
            state="MG",
        )
        response = client.post("/api/auth/register", json=data)
        assert response.status_code == 201, response.text
        assert (
            client.post(
                "/api/auth/login", json={"email": data["email"], "password": data["password"]}
            ).status_code
            == 200
        )
        return response.json()

    return create
