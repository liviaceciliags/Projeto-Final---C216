from io import BytesIO
from uuid import uuid4

from PIL import Image, ImageOps, UnidentifiedImageError
from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.models.product import Product
from app.models.user import User

MAX_PHOTO_BYTES = 8 * 1024 * 1024
MAX_PHOTO_PIXELS = 32_000_000


def normalize_photo(data: bytes) -> bytes:
    if len(data) > MAX_PHOTO_BYTES:
        raise DomainError(413, "A foto deve ter no máximo 8 MB.")
    try:
        with Image.open(BytesIO(data), formats=["JPEG", "PNG", "WEBP"]) as source:
            if source.width * source.height > MAX_PHOTO_PIXELS:
                raise DomainError(422, "A foto deve ter no máximo 32 megapixels.")
            if getattr(source, "is_animated", False):
                raise DomainError(422, "Escolha uma foto sem animação.")
            source.load()
            picture = ImageOps.exif_transpose(source)
            picture.thumbnail((1600, 1600))
            # Re-encode pixels only: no EXIF, GPS, filenames or embedded metadata survives.
            clean = Image.new("RGB", picture.size, "white")
            if "A" in picture.getbands() or "transparency" in picture.info:
                picture = picture.convert("RGBA")
                clean.paste(picture, mask=picture.getchannel("A"))
            else:
                clean.paste(picture.convert("RGB"))
            output = BytesIO()
            clean.save(output, format="JPEG", quality=85, optimize=True)
            return output.getvalue()
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError) as exc:
        raise DomainError(422, "Foto inválida. Envie uma imagem JPEG, PNG ou WebP.") from exc


class PhotoService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def save(self, entity: Product | User, data: bytes | None) -> None:
        entity.photo_data = normalize_photo(data) if data is not None else None
        entity.photo_version = uuid4().hex if data is not None else None
        self.db.commit()

    def profile(self, user_id: int) -> bytes:
        user = self.db.get(User, user_id)
        if not user or not user.is_active or not user.photo_version:
            raise DomainError(404, "Foto não encontrada.")
        return user.photo_data
