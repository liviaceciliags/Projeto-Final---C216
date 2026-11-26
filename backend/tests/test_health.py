import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.config import Settings
from app.main import create_app


def test_health():
    with TestClient(create_app()) as client:
        assert client.get("/health").json() == {"status": "ok"}


@pytest.mark.parametrize(
    "origin,allowed", [("http://localhost:5173", True), ("https://evil.test", False)]
)
def test_cors(origin, allowed):
    with TestClient(create_app()) as client:
        response = client.options(
            "/health",
            headers={"Origin": origin, "Access-Control-Request-Method": "GET"},
        )
    assert (response.headers.get("access-control-allow-origin") == origin) is allowed


def test_wildcard_cors_is_rejected():
    with pytest.raises(ValidationError):
        Settings(cors_origins="*")
