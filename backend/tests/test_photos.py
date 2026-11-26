from io import BytesIO

import pytest
from PIL import Image
from test_products import PRODUCT

from app.core.errors import DomainError
from app.services.photos import MAX_PHOTO_BYTES, normalize_photo


def photo_bytes(format="JPEG"):
    output = BytesIO()
    image = Image.new("RGB", (40, 30), "green")
    exif = Image.Exif()
    exif[270] = "Private camera metadata"
    image.save(output, format=format, exif=exif)
    return output.getvalue()


@pytest.mark.parametrize("format", ["JPEG", "PNG", "WEBP"])
def test_photo_reencoded_without_metadata(format):
    result = normalize_photo(photo_bytes(format))
    with Image.open(BytesIO(result)) as image:
        assert image.format == "JPEG"
        assert not image.getexif()
        assert image.size == (40, 30)


def test_photo_validation_and_resize():
    for invalid in (b"<svg></svg>", b"not an image", photo_bytes()[:30]):
        with pytest.raises(DomainError) as exc:
            normalize_photo(invalid)
        assert exc.value.status == 422
    with pytest.raises(DomainError) as exc:
        normalize_photo(b"x" * (MAX_PHOTO_BYTES + 1))
    assert exc.value.status == 413
    buffer = BytesIO()
    Image.new("RGB", (2000, 1000)).save(buffer, "PNG")
    with Image.open(BytesIO(normalize_photo(buffer.getvalue()))) as image:
        assert image.size == (1600, 800)


def test_product_photo_ownership_public_cover_and_removal(client, account):
    account("producer")
    product = client.post("/api/products", json=PRODUCT).json()
    path = f"/api/products/{product['id']}/photo"
    assert client.post(path, content=b"fake").status_code == 422
    response = client.post(path, content=photo_bytes())
    assert response.status_code == 200
    url = response.json()["photo_url"]
    assert client.get("/api/products").json()[0]["photo_url"] == url
    assert "photo_data" not in response.json()
    account("producer", "another@example.com")
    assert client.post(path, content=photo_bytes()).status_code == 403
    assert client.delete(path).status_code == 403
    client.post("/api/auth/logout")
    response = client.get(url)
    assert response.status_code == 200
    assert response.headers["content-type"] == "image/jpeg"
    assert client.post(path, content=photo_bytes()).status_code == 401
    client.post(
        "/api/auth/login", json={"email": "producer@example.com", "password": "senha-segura-123"}
    )
    assert client.delete(path).json()["photo_url"] is None
    assert client.get(url).status_code == 404


def test_profile_photo_is_saved_replaced_and_removed(client, account):
    account()
    path = "/api/auth/me/photo"
    assert client.post(path, content=b"x" * (MAX_PHOTO_BYTES + 1)).status_code == 413
    first = client.post(path, content=photo_bytes()).json()
    second = client.post(path, content=photo_bytes("PNG")).json()
    assert first["photo_url"] != second["photo_url"]
    assert client.get("/api/auth/me").json()["photo_url"] == second["photo_url"]
    assert client.get(second["photo_url"]).status_code == 200
    assert client.delete(path).json()["photo_url"] is None
    assert client.get(second["photo_url"]).status_code == 404
