from datetime import timedelta

from sqlalchemy import func, select
from test_orders import buy, login
from test_products import PRODUCT

from app.core.dates import market_today
from app.models.notification import Notification
from app.models.product import Product
from app.models.user import User


def notifications(client):
    response = client.get("/api/notifications")
    assert response.status_code == 200, response.text
    return response.json()


def test_order_notifications_are_private_idempotent_and_readable(client, account, db):
    order, _, _, _, data = buy(client, account)
    first = notifications(client)
    assert first["unread_count"] == 1
    assert first["items"][0]["title"] == "Pedido recebido"
    assert "user_id" not in first["items"][0]
    assert client.post("/api/orders", json=data).status_code == 201
    assert notifications(client) == first
    notification_id = first["items"][0]["id"]
    account("customer", "outsider@example.com")
    assert notifications(client)["items"] == []
    assert client.patch(f"/api/notifications/{notification_id}/read").status_code == 404
    assert client.post("/api/notifications/read-all").status_code == 204
    login(client, "customer")
    assert notifications(client)["unread_count"] == 1
    assert client.patch(f"/api/notifications/{notification_id}/read").status_code == 204
    assert notifications(client)["unread_count"] == 0
    login(client, "producer")
    assert notifications(client)["unread_count"] == 1
    assert client.patch(f"/api/orders/{order['id']}", json={"action": "confirm"}).status_code == 200
    assert client.patch(f"/api/orders/{order['id']}", json={"action": "confirm"}).status_code == 409
    assert notifications(client)["unread_count"] == 2
    login(client, "customer")
    assert notifications(client)["unread_count"] == 1
    client.cookies.clear()
    assert client.get("/api/notifications").status_code == 401
    assert client.post("/api/notifications/read-all").status_code == 401
    assert db.scalar(select(func.count()).select_from(Notification)) == 4


def test_courier_receives_regional_delivery_and_assigned_status_changes(client, account, db):
    order, _, _, _, _ = buy(client, account, "delivery")
    local = account("courier")
    far = account("courier", "far@example.com")
    db.get(User, far["id"]).city = "Outra cidade"
    db.commit()
    login(client, "producer")
    for action in ["confirm", "ready"]:
        assert (
            client.patch(f"/api/orders/{order['id']}", json={"action": action}).status_code == 200
        )
    login(client, "courier")
    available = notifications(client)["items"]
    assert len(available) == 1
    assert available[0]["href"] == "/orders?tab=available"
    for action in ["claim", "complete"]:
        assert (
            client.patch(f"/api/orders/{order['id']}", json={"action": action}).status_code == 200
        )
    assert notifications(client)["items"][0]["title"] == "Pedido concluído"
    assert (
        db.scalar(
            select(func.count()).select_from(Notification).where(Notification.user_id == far["id"])
        )
        == 0
    )
    assert (
        db.scalar(
            select(func.count())
            .select_from(Notification)
            .where(Notification.user_id == local["id"])
        )
        == 3
    )
    for role in ["producer", "customer"]:
        login(client, role)
        assert notifications(client)["items"][0]["title"] == "Pedido concluído"


def test_expiry_alerts_are_persistent_deduplicated_and_keep_read_state(client, account, db):
    _, product, _, _, _ = buy(client, account)
    stored = db.get(Product, product["id"])
    stored.harvested_on = market_today() - timedelta(days=3)
    stored.expires_on = market_today() - timedelta(days=1)
    db.commit()
    login(client, "producer")
    first = notifications(client)
    assert first["items"][0]["title"] == "Produto vencido"
    assert first["items"][0]["href"] == f"/products/{product['id']}/edit"
    for _ in range(3):
        assert notifications(client) == first
    assert client.post("/api/notifications/read-all").status_code == 204
    assert notifications(client)["unread_count"] == 0
    login(client, "customer")
    assert notifications(client)["items"][0]["title"] == "Produto vencido"
    assert notifications(client)["items"][0]["href"] == "/orders"


def test_pending_dates_and_product_availability_changes(client, account, db):
    producer = account("producer")
    product = Product(
        **{k: v for k, v in PRODUCT.items() if k not in {"harvested_on", "expires_on"}},
        producer_id=producer["id"],
    )
    db.add(product)
    db.commit()
    assert notifications(client)["items"][0]["title"] == "Preencha as datas do produto"
    assert client.patch(f"/api/products/{product.id}", json=PRODUCT).status_code == 200
    assert "disponível na feira" in notifications(client)["items"][0]["message"]
    assert client.patch(f"/api/products/{product.id}", json=PRODUCT).status_code == 200
    assert len(notifications(client)["items"]) == 2
    assert client.delete(f"/api/products/{product.id}").status_code == 204
    assert "retirado da feira" in notifications(client)["items"][0]["message"]


def test_notification_pagination_and_limits(client, account, db):
    user = account()
    for i in range(23):
        db.add(
            Notification(
                user_id=user["id"],
                event_key=f"test:{i}",
                title="Teste",
                message="Mensagem",
                href="/orders",
            )
        )
    db.commit()
    first = notifications(client)
    second = client.get("/api/notifications?offset=20").json()
    assert len(first["items"]) == 20
    assert len(second["items"]) == 3
    assert first["unread_count"] == second["unread_count"] == 23
    assert not {x["id"] for x in first["items"]} & {x["id"] for x in second["items"]}
    assert client.get("/api/notifications?limit=101").status_code == 422
    assert client.get("/api/notifications?offset=-1").status_code == 422
