from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.order import Order
from app.models.review import Review
from app.models.user import User


class ReviewRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def summaries(self, product_ids: list[int]) -> dict[int, tuple[float, int]]:
        if not product_ids:
            return {}
        rows = self.db.execute(
            select(Order.product_id, func.avg(Review.rating), func.count(Review.order_id))
            .join(Review, Review.order_id == Order.id)
            .where(Order.product_id.in_(product_ids))
            .group_by(Order.product_id)
        )
        return {
            product_id: (round(float(average), 1), count) for product_id, average, count in rows
        }

    def for_product(self, product_id: int, offset: int, limit: int):
        return self.db.execute(
            select(Review, User)
            .join(Order, Order.id == Review.order_id)
            .join(User, User.id == Order.customer_id)
            .where(Order.product_id == product_id)
            .order_by(Review.created_at.desc(), Review.order_id.desc())
            .offset(offset)
            .limit(limit)
        ).all()
