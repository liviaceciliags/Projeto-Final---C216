from uuid import uuid4

from test_products import PRODUCT

from app.models.product import Product


def buy(client, account, fulfillment="pickup", quantity=2):
    producer = account("producer")
    product = client.post("/api/products", json=PRODUCT).json()
    customer = account()
    data = dict(
        product_id=product["id"],
        quantity=quantity,
        fulfillment=fulfillment,
        address="Rua da Feira, 123",
        request_key=str(uuid4()),
    )
    result = client.post("/api/orders", json=data)
    assert result.status_code == 201, result.text
    return result.json(), product, producer, customer, data


def login(client, role):
    assert (
        client.post(
            "/api/auth/login", json={"email": f"{role}@example.com", "password": "senha-segura-123"}
        ).status_code
        == 200
    )


def test_purchase_snapshot_stock_idempotency_and_cancel(client, account, db):
    order, product, _, _, data = buy(client, account)
    assert order["total"] == "17.00"
    assert db.get(Product, product["id"]).stock == 8
    assert client.post("/api/orders", json=data).json()["id"] == order["id"]
    assert db.get(Product, product["id"]).stock == 8
    assert client.post("/api/orders", json={**data, "quantity": 3}).status_code == 409
    login(client, "producer")
    client.patch(f"/api/products/{product['id']}", json={**PRODUCT, "price": "10.00", "stock": 8})
    assert client.get("/api/orders").json()[0]["unit_price"] == "8.50"
    login(client, "customer")
    assert client.patch(f"/api/orders/{order['id']}", json={"action": "cancel"}).status_code == 200
    assert db.get(Product, product["id"]).stock == 10
    assert client.patch(f"/api/orders/{order['id']}", json={"action": "cancel"}).status_code == 409
    assert db.get(Product, product["id"]).stock == 10


def test_delivery_lifecycle_and_privacy(client, account):
    order, _, _, _, _ = buy(client, account, "delivery")
    account("customer", "outsider@example.com")
    assert client.get("/api/orders").json() == []
    assert client.patch(f"/api/orders/{order['id']}", json={"action": "cancel"}).status_code == 403
    login(client, "producer")
    for action in ("confirm", "ready"):
        assert (
            client.patch(f"/api/orders/{order['id']}", json={"action": action}).status_code == 200
        )
    account("courier")
    available = client.get("/api/orders/available").json()
    assert available[0]["id"] == order["id"]
    assert "address" not in available[0]
    assert (
        client.patch(f"/api/orders/{order['id']}", json={"action": "claim"}).json()["status"]
        == "in_transit"
    )
    account("courier", "other-courier@example.com")
    assert client.patch(f"/api/orders/{order['id']}", json={"action": "claim"}).status_code == 409
    login(client, "courier")
    assert (
        client.patch(f"/api/orders/{order['id']}", json={"action": "complete"}).json()["status"]
        == "completed"
    )


def test_insufficient_stock_and_invalid_transition(client, account):
    order, product, _, _, data = buy(client, account, quantity=10)
    assert (
        client.post(
            "/api/orders", json={**data, "request_key": str(uuid4()), "quantity": 1}
        ).status_code
        == 409
    )
    assert (
        client.patch(f"/api/orders/{order['id']}", json={"action": "complete"}).status_code == 409
    )
    login(client, "producer")
    for action in ("confirm", "ready", "complete"):
        assert (
            client.patch(f"/api/orders/{order['id']}", json={"action": action}).status_code == 200
        )
    assert client.get(f"/api/products/{product['id']}").json()["stock"] == 0


def test_delivery_region_and_address(client, account):
    _, _, _, _, data = buy(client, account)
    client.patch("/api/auth/me", json={"name": "Teste", "city": "Outra", "state": "SP"})
    assert (
        client.post(
            "/api/orders", json={**data, "request_key": str(uuid4()), "fulfillment": "delivery"}
        ).status_code
        == 409
    )
