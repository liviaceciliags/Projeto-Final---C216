from datetime import timedelta

import pytest

from app.core.dates import market_today

PRODUCT = dict(
    name="Tomate da horta",
    description="Colhido hoje, direto do produtor.",
    category="vegetables",
    unit="kg",
    price="8.50",
    stock=10,
    city="Santa Rita do Sapucaí",
    state="MG",
    pickup_address="Sítio Esperança, km 2",
    delivery_available=True,
    harvested_on=market_today().isoformat(),
    expires_on=(market_today() + timedelta(days=7)).isoformat(),
)


def test_crud_and_search(client, account):
    account("producer")
    created = client.post("/api/products", json=PRODUCT)
    assert created.status_code == 201
    product_id = created.json()["id"]
    assert (
        client.get("/api/products?search=tomate&state=MG&delivery=true").json()[0]["id"]
        == product_id
    )
    assert client.get("/api/products?city=outra").json() == []
    assert (
        client.patch(f"/api/products/{product_id}", json={**PRODUCT, "price": "9.00"}).status_code
        == 200
    )
    assert client.get(f"/api/products/{product_id}").json()["price"] == "9.00"
    assert client.delete(f"/api/products/{product_id}").status_code == 204
    assert client.get(f"/api/products/{product_id}").status_code == 404
    assert client.get("/api/products").json() == []


def test_ownership_and_role(client, account):
    account("producer")
    product_id = client.post("/api/products", json=PRODUCT).json()["id"]
    account("producer", "other@example.com")
    assert client.delete(f"/api/products/{product_id}").status_code == 403
    assert client.patch(f"/api/products/{product_id}", json=PRODUCT).status_code == 403
    account("customer")
    assert client.post("/api/products", json=PRODUCT).status_code == 403
    client.post("/api/auth/logout")
    assert client.post("/api/products", json=PRODUCT).status_code == 401


@pytest.mark.parametrize(
    "field,value", [("stock", -1), ("price", "0"), ("price", "2.001"), ("state", "ZZ")]
)
def test_invalid_product(client, account, field, value):
    account("producer")
    assert client.post("/api/products", json={**PRODUCT, field: value}).status_code == 422
