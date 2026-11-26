from test_orders import buy, login
from test_products import PRODUCT
from test_reviews import complete


def test_history_is_private_and_applies_to_all_products_from_same_producer(client, account):
    order, product, _, _, _ = buy(client, account)
    path = f"/api/products/{product['id']}"
    assert client.get(path).json()["purchased_from_producer"] is False
    complete(client, order)
    assert client.get(path).json()["purchased_from_producer"] is True
    login(client, "producer")
    another = client.post("/api/products", json={**PRODUCT, "name": "Outra colheita"}).json()
    assert client.get(path).json()["purchased_from_producer"] is False
    login(client, "customer")
    assert client.get(f"/api/products/{another['id']}").json()["purchased_from_producer"] is True
    assert all(item["purchased_from_producer"] for item in client.get("/api/products").json())
    account("customer", "other@example.com")
    assert client.get(path).json()["purchased_from_producer"] is False
    client.post("/api/auth/logout")
    assert client.get(path).json()["purchased_from_producer"] is False


def test_canceled_purchase_does_not_mark_producer(client, account):
    order, product, _, _, _ = buy(client, account)
    client.patch(f"/api/orders/{order['id']}", json={"action": "cancel"})
    assert client.get(f"/api/products/{product['id']}").json()["purchased_from_producer"] is False
