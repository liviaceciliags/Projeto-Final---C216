from test_products import PRODUCT

PROFILE = {"name": "Sítio da Feira", "city": "Santa Rita do Sapucaí", "state": "MG", "bio": ""}


def test_producer_methods_are_public_and_updates_preserve_omitted_choices(client, account):
    account("producer")
    product = client.post("/api/products", json=PRODUCT).json()
    assert product["payment_methods"] == []
    path = f"/api/products/{product['id']}"
    for methods in (["pix", "cash", "card"], ["pix", "cash"], ["card"], []):
        result = client.patch("/api/auth/me", json={**PROFILE, "payment_methods": methods})
        assert result.status_code == 200, result.text
        assert result.json()["payment_methods"] == sorted(methods)
        assert client.get(path).json()["payment_methods"] == sorted(methods)
        assert client.get("/api/products").json()[0]["payment_methods"] == sorted(methods)
    client.patch("/api/auth/me", json={**PROFILE, "payment_methods": ["pix"]})
    assert client.patch("/api/auth/me", json=PROFILE).json()["payment_methods"] == ["pix"]
    assert (
        client.patch("/api/auth/me", json={**PROFILE, "payment_methods": ["bitcoin"]}).status_code
        == 422
    )


def test_other_roles_cannot_set_payment_methods(client, account):
    account()
    assert (
        client.patch("/api/auth/me", json={**PROFILE, "payment_methods": ["pix"]}).status_code
        == 403
    )
