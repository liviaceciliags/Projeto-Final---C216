from datetime import datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.review import Review
from app.models.user import utcnow


class Order(Base):
    __tablename__ = "orders"
    __table_args__ = (
        CheckConstraint("quantity > 0", name="order_positive_quantity"),
        CheckConstraint("unit_price > 0", name="order_positive_price"),
        CheckConstraint("fulfillment IN ('pickup','delivery')", name="order_fulfillment"),
        CheckConstraint(
            "status IN ('placed','confirmed','ready','in_transit','completed','canceled')",
            name="order_status",
        ),
        UniqueConstraint("customer_id", "request_key", name="order_request_key"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    customer_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    producer_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    courier_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), index=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"))
    request_key: Mapped[str] = mapped_column(String(36))
    product_name: Mapped[str] = mapped_column(String(100))
    quantity: Mapped[int]
    unit: Mapped[str] = mapped_column(String(20))
    unit_price: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    fulfillment: Mapped[str] = mapped_column(String(20))
    address: Mapped[str] = mapped_column(String(250))
    pickup_address: Mapped[str] = mapped_column(String(250))
    city: Mapped[str] = mapped_column(String(100))
    state: Mapped[str] = mapped_column(String(2))
    status: Mapped[str] = mapped_column(String(20), default="placed", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    review: Mapped[Review | None] = relationship(lazy="selectin", uselist=False)
