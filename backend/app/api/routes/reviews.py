from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.dependencies import require_role
from app.database import get_db
from app.models.user import User
from app.schemas.review import PublicReviewRead, ReviewInput, ReviewRead
from app.services.reviews import ReviewService

router = APIRouter(tags=["avaliações"])


@router.post("/api/orders/{order_id}/review", response_model=ReviewRead, status_code=201)
def create_review(
    order_id: int,
    data: ReviewInput,
    user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    return ReviewService(db).create(order_id, user, data)


@router.get("/api/products/{product_id}/reviews", response_model=list[PublicReviewRead])
def list_reviews(
    product_id: int,
    offset: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
):
    return ReviewService(db).public(product_id, offset, limit)
