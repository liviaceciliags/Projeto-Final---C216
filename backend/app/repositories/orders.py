from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.order import Order
from app.models.user import User


class OrderRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def purchased_producers(self, customer_id: int, producer_ids: list[int]) -> set[int]:
        return (
            set(
                self.db.scalars(
                    select(Order.producer_id)
                    .where(
                        Order.customer_id == customer_id,
                        Order.producer_id.in_(producer_ids),
                        Order.status == "completed",
                    )
                    .distinct()
                )
            )
            if producer_ids
            else set()
        )

    def get(self, order_id: int) -> Order | None:
        return self.db.scalar(select(Order).where(Order.id == order_id).with_for_update())

    def by_request(self, customer_id: int, key: str) -> Order | None:
        return self.db.scalar(
            select(Order).where(
                Order.customer_id == customer_id,
                Order.request_key == key,
            )
        )

    def for_user(self, user: User, offset: int) -> list[Order]:
        column = {
            "customer": Order.customer_id,
            "producer": Order.producer_id,
            "courier": Order.courier_id,
        }.get(user.role)
        query = select(Order)
        if column is not None:
            query = query.where(column == user.id)
        return list(self.db.scalars(query.order_by(Order.id.desc()).offset(offset).limit(100)))

    def available(self, user: User, offset: int) -> list[Order]:
        return list(
            self.db.scalars(
                select(Order)
                .where(
                    Order.status == "ready",
                    Order.fulfillment == "delivery",
                    Order.courier_id.is_(None),
                    func.lower(Order.city) == user.city.lower(),
                    Order.state == user.state,
                )
                .order_by(Order.id)
                .offset(offset)
                .limit(100)
            )
        )
