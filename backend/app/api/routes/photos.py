from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.api.dependencies import current_user, optional_user, require_role
from app.core.errors import DomainError
from app.database import get_db
from app.models.user import User
from app.schemas.product import ProductRead
from app.schemas.user import UserRead
from app.services.photos import MAX_PHOTO_BYTES, PhotoService
from app.services.products import ProductService

router = APIRouter(tags=["fotos"])


async def photo_body(request: Request) -> bytes:
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > MAX_PHOTO_BYTES:
            raise DomainError(413, "A foto deve ter no máximo 8 MB.")
        data.extend(chunk)
    return bytes(data)


@router.post("/api/products/{product_id}/photo", response_model=ProductRead)
async def upload_product_photo(
    product_id: int,
    request: Request,
    user: User = Depends(require_role("producer")),
    db: Session = Depends(get_db),
):
    data = await photo_body(request)

    def save():
        service = ProductService(db)
        product = service.owned(product_id, user)
        PhotoService(db).save(product, data)
        return service.read(product)

    return await run_in_threadpool(save)


@router.delete("/api/products/{product_id}/photo", response_model=ProductRead)
def delete_product_photo(
    product_id: int,
    user: User = Depends(require_role("producer")),
    db: Session = Depends(get_db),
):
    service = ProductService(db)
    product = service.owned(product_id, user)
    PhotoService(db).save(product, None)
    return service.read(product)


@router.get("/api/products/{product_id}/photo")
def get_product_photo(
    product_id: int, db: Session = Depends(get_db), viewer: User | None = Depends(optional_user)
):
    service = ProductService(db)
    product = service.repository.get(product_id)
    if not (product and viewer and viewer.role == "producer" and viewer.id == product.producer_id):
        service.get_public(product_id)
    if not product or not product.is_active or not product.photo_url:
        raise DomainError(404, "Foto não encontrada.")
    return Response(product.photo_data, media_type="image/jpeg")


@router.post("/api/auth/me/photo", response_model=UserRead)
async def upload_profile_photo(
    request: Request, user: User = Depends(current_user), db: Session = Depends(get_db)
):
    data = await photo_body(request)
    await run_in_threadpool(PhotoService(db).save, user, data)
    return user


@router.delete("/api/auth/me/photo", response_model=UserRead)
def delete_profile_photo(user: User = Depends(current_user), db: Session = Depends(get_db)):
    PhotoService(db).save(user, None)
    return user


@router.get("/api/profiles/{user_id}/photo")
def get_profile_photo(user_id: int, db: Session = Depends(get_db)):
    return Response(PhotoService(db).profile(user_id), media_type="image/jpeg")
