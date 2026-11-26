from uuid import uuid4

import pytest
from sqlalchemy.exc import IntegrityError
from test_orders import buy, login

from app.models.review import Review


def complete(client, order):
    login(client, "producer")
    for action in ("confirm", "ready", "complete"):
        response = client.patch(f"/api/orders/{order['id']}", json={"action": action})
        assert response.status_code == 200, response.text
    login(client, "customer")


def test_only_buyer_of_completed_order_can_review_once(client, account, db):
    order, product, _, _, _ = buy(client, account)
    path = f"/api/orders/{order['id']}/review"
    review = {"rating": 5, "comment": "Produtos frescos e bem embalados!"}
    assert client.post(path, json=review).status_code == 409
    account("customer", "outsider@example.com")
    assert client.post(path, json=review).status_code == 403
    complete(client, order)
    login(client, "producer")
    assert client.post(path, json=review).status_code == 403
    login(client, "customer")
    assert client.post(path, json=review).status_code == 201
    assert client.post(path, json=review).status_code == 409
    db.expire_all()
    assert client.get("/api/orders").json()[0]["review"]["rating"] == 5
    client.post("/api/auth/logout")
    assert client.post(path, json=review).status_code == 401
    public = client.get(f"/api/products/{product['id']}/reviews").json()
    assert public[0]["comment"] == review["comment"]
    assert public[0]["reviewer_name"] == "Pessoa"
    assert not {"order_id", "email", "customer_id", "address"} & public[0].keys()
    with pytest.raises(IntegrityError):
        db.add(Review(order_id=order["id"], rating=4))
        db.commit()
    db.rollback()


@pytest.mark.parametrize("rating", [0, 6, 1.5, True, "5"])
def test_review_rating_is_validated(client, account, rating):
    account()
    assert client.post("/api/orders/1/review", json={"rating": rating}).status_code == 422


def test_canceled_order_and_long_comment_cannot_be_reviewed(client, account):
    order, _, _, _, _ = buy(client, account)
    client.patch(f"/api/orders/{order['id']}", json={"action": "cancel"})
    path = f"/api/orders/{order['id']}/review"
    assert client.post(path, json={"rating": 5}).status_code == 409
    assert client.post(path, json={"rating": 5, "comment": "x" * 1001}).status_code == 422
    assert client.post("/api/orders/999/review", json={"rating": 5}).status_code == 404


def test_product_rating_average_pagination_and_hidden_product(client, account):
    order, product, _, _, data = buy(client, account)
    complete(client, order)
    client.post(f"/api/orders/{order['id']}/review", json={"rating": 5, "comment": "Ótimo"})
    second = client.post("/api/orders", json={**data, "request_key": str(uuid4())}).json()
    complete(client, second)
    client.post(f"/api/orders/{second['id']}/review", json={"rating": 2})
    path = f"/api/products/{product['id']}"
    assert client.get(path).json()["average_rating"] == 3.5
    listed = client.get("/api/products").json()[0]
    assert listed["average_rating"] == 3.5
    assert listed["review_count"] == 2
    assert len(client.get(f"{path}/reviews?limit=1").json()) == 1
    assert client.get(f"{path}/reviews?offset=2").json() == []
    login(client, "producer")
    client.delete(path)
    assert client.get(f"{path}/reviews").status_code == 404
