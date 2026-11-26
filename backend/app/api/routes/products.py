from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.dependencies import optional_user, require_role
from app.database import get_db
from app.models.user import User
from app.repositories.orders import OrderRepository
from app.repositories.reviews import ReviewRepository
from app.schemas.product import ProductInput, ProductRead
from app.services.products import ProductService

router = APIRouter(prefix="/api/products", tags=["produtos"])


@router.get("", response_model=list[ProductRead])
def list_products(
    search: str = Query("", max_length=100),
    city: str = Query("", max_length=100),
    state: str = Query("", max_length=2),
    category: str = Query("", max_length=30),
    delivery: bool | None = None,
    producer_id: int | None = None,
    offset: int = Query(0, ge=0),
    limit: int = Query(24, ge=1, le=100),
    db: Session = Depends(get_db),
    viewer: User | None = Depends(optional_user),
):
    service = ProductService(db)
    rows = service.repository.list(
        search=search,
        city=city,
        state=state,
        category=category,
        delivery=delivery,
        producer_id=producer_id,
        offset=offset,
        limit=limit,
    )
    summaries = ReviewRepository(db).summaries([product.id for product, _ in rows])
    purchased = (
        OrderRepository(db).purchased_producers(
            viewer.id, [product.producer_id for product, _ in rows]
        )
        if viewer and viewer.role == "customer"
        else set()
    )
    return [
        service.read(
            product, name, summaries.get(product.id, (None, 0)), product.producer_id in purchased
        )
        for product, name in rows
    ]


@router.get("/mine", response_model=list[ProductRead])
def my_products(
    user: User = Depends(require_role("producer")),
    db: Session = Depends(get_db),
    offset: int = Query(0, ge=0),
):
    service = ProductService(db)
    rows = service.repository.list(producer_id=user.id, include_unavailable=True, offset=offset)
    summaries = ReviewRepository(db).summaries([product.id for product, _ in rows])
    return [
        service.read(product, name, summaries.get(product.id, (None, 0))) for product, name in rows
    ]


@router.get("/{product_id}/manage", response_model=ProductRead)
def manage_product(
    product_id: int, user: User = Depends(require_role("producer")), db: Session = Depends(get_db)
):
    service = ProductService(db)
    return service.read(service.owned(product_id, user))


@router.get("/{product_id}", response_model=ProductRead)
def get_product(
    product_id: int, db: Session = Depends(get_db), viewer: User | None = Depends(optional_user)
):
    return ProductService(db).get_public(product_id, viewer)


@router.post("", response_model=ProductRead, status_code=201)
def create_product(
    data: ProductInput,
    user: User = Depends(require_role("producer")),
    db: Session = Depends(get_db),
):
    return ProductService(db).create(data, user)


@router.patch("/{product_id}", response_model=ProductRead)
def update_product(
    product_id: int,
    data: ProductInput,
    user: User = Depends(require_role("producer")),
    db: Session = Depends(get_db),
):
    return ProductService(db).update(product_id, data, user)


@router.delete("/{product_id}", status_code=204)
def delete_product(
    product_id: int, user: User = Depends(require_role("producer")), db: Session = Depends(get_db)
):
    ProductService(db).delete(product_id, user)
