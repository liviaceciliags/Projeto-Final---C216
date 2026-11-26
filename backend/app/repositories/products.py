from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core import dates
from app.models.product import Product
from app.models.user import User


class ProductRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, product_id: int, *, lock: bool = False) -> Product | None:
        query = select(Product).where(Product.id == product_id)
        return self.db.scalar(query.with_for_update() if lock else query)

    def list(
        self,
        *,
        search: str = "",
        city: str = "",
        state: str = "",
        category: str = "",
        delivery: bool | None = None,
        producer_id: int | None = None,
        offset: int = 0,
        limit: int = 24,
        include_unavailable: bool = False,
    ) -> list[tuple[Product, str]]:
        query = (
            select(Product, User.name)
            .join(User, Product.producer_id == User.id)
            .where(Product.is_active.is_(True), User.is_active.is_(True))
        )
        if not include_unavailable:
            query = query.where(
                Product.harvested_on.is_not(None), Product.expires_on >= dates.market_today()
            )
        for column, value in ((Product.name, search), (Product.city, city)):
            if value:
                query = query.where(column.icontains(value, autoescape=True))
        if state:
            query = query.where(Product.state == state.upper())
        if category:
            query = query.where(Product.category == category)
        if delivery is not None:
            query = query.where(Product.delivery_available == delivery)
        if producer_id is not None:
            query = query.where(Product.producer_id == producer_id)
        return list(self.db.execute(query.order_by(Product.id.desc()).offset(offset).limit(limit)))
