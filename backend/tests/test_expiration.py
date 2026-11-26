from datetime import timedelta
from uuid import uuid4

import pytest
from test_products import PRODUCT

from app.core import dates
from app.models.product import Product


def test_expiry_is_inclusive_then_hidden_and_purchase_blocked(client, account, monkeypatch):
    today = dates.market_today()
    producer = account("producer")
    product = client.post("/api/products", json={**PRODUCT, "expires_on": today.isoformat()}).json()
    path = f"/api/products/{product['id']}"
    assert client.get(path).status_code == 200
    monkeypatch.setattr(dates, "market_today", lambda: today + timedelta(days=1))
    own = client.get("/api/products/mine").json()
    assert own[0]["availability"] == "expired"
    assert client.get(f"{path}/manage").status_code == 200
    assert client.get(path).status_code == 404
    assert client.get(f"/api/products?producer_id={producer['id']}").json() == []
    account()
    assert client.get(f"{path}/manage").status_code == 403
    result = client.post(
        "/api/orders",
        json={
            "product_id": product["id"],
            "quantity": 1,
            "fulfillment": "pickup",
            "request_key": str(uuid4()),
        },
    )
    assert result.status_code == 409


def test_legacy_products_wait_for_real_dates_without_being_deleted(client, account, db):
    producer = account("producer")
    legacy = Product(
        **{
            key: value
            for key, value in PRODUCT.items()
            if key not in {"harvested_on", "expires_on"}
        },
        producer_id=producer["id"],
    )
    db.add(legacy)
    db.commit()
    assert client.get("/api/products").json() == []
    assert client.get("/api/products/mine").json()[0]["availability"] == "pending_dates"
    assert client.patch(f"/api/products/{legacy.id}", json=PRODUCT).status_code == 200
    assert client.get("/api/products").json()[0]["id"] == legacy.id


@pytest.mark.parametrize(
    "change",
    [
        {"harvested_on": None},
        {"expires_on": None},
        {"expires_on": "2000-01-01"},
        {"harvested_on": "2099-01-01", "expires_on": "2099-01-02"},
    ],
)
def test_invalid_dates_are_rejected(client, account, change):
    account("producer")
    assert client.post("/api/products", json={**PRODUCT, **change}).status_code == 422
