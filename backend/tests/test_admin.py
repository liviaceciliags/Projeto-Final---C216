from test_products import PRODUCT

from app.models.user import User


def test_admin_authorization_moderation_and_session_revocation(client, account, db):
    producer = account("producer")
    product = client.post("/api/products", json=PRODUCT).json()
    producer_token = client.cookies["feira_session"]
    assert client.get("/api/admin/users").status_code == 403
    admin = account("customer")
    db.get(User, admin["id"]).role = "admin"
    db.commit()
    assert client.get("/api/admin/users").status_code == 200
    assert "password_hash" not in client.get("/api/admin/users").text
    assert (
        client.patch(f"/api/admin/products/{product['id']}", json={"is_active": False}).status_code
        == 200
    )
    assert client.get("/api/products").json() == []
    assert (
        client.patch(f"/api/admin/users/{producer['id']}", json={"is_active": False}).status_code
        == 200
    )
    assert (
        client.patch(f"/api/admin/users/{producer['id']}", json={"is_active": True}).status_code
        == 200
    )
    assert (
        client.patch(f"/api/admin/users/{admin['id']}", json={"is_active": False}).status_code
        == 409
    )
    client.cookies.clear()
    client.cookies.set("feira_session", producer_token)
    assert client.get("/api/auth/me").status_code == 401
