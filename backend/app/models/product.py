from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, Date, DateTime, ForeignKey, LargeBinary, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core import dates
from app.database import Base
from app.models.user import utcnow


class Product(Base):
    __tablename__ = "products"
    __table_args__ = (
        CheckConstraint("price > 0", name="product_positive_price"),
        CheckConstraint("stock >= 0", name="product_nonnegative_stock"),
        CheckConstraint(
            "(harvested_on IS NULL AND expires_on IS NULL) OR "
            "(harvested_on IS NOT NULL AND expires_on IS NOT NULL AND expires_on >= harvested_on)",
            name="product_dates_order",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    producer_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    name: Mapped[str] = mapped_column(String(100))
    description: Mapped[str] = mapped_column(String(1000))
    category: Mapped[str] = mapped_column(String(30))
    unit: Mapped[str] = mapped_column(String(20))
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    stock: Mapped[int]
    city: Mapped[str] = mapped_column(String(100), index=True)
    state: Mapped[str] = mapped_column(String(2))
    pickup_address: Mapped[str] = mapped_column(String(250))
    delivery_available: Mapped[bool]
    harvested_on: Mapped[date | None] = mapped_column(Date)
    expires_on: Mapped[date | None] = mapped_column(Date, index=True)
    is_active: Mapped[bool] = mapped_column(default=True)
    photo_data: Mapped[bytes | None] = mapped_column(LargeBinary, deferred=True)
    photo_version: Mapped[str | None] = mapped_column(String(32))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    @property
    def photo_url(self) -> str | None:
        return (
            f"/api/products/{self.id}/photo?v={self.photo_version}" if self.photo_version else None
        )

    @property
    def availability(self) -> str:
        if not self.is_active:
            return "inactive"
        if self.harvested_on is None or self.expires_on is None:
            return "pending_dates"
        if self.expires_on < dates.market_today():
            return "expired"
        return "available" if self.stock > 0 else "sold_out"
